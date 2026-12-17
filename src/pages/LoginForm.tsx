import { useState, useContext } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { jwtDecode } from "jwt-decode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserRound, Lock, Eye, EyeOff, Hash, ShieldCheck, UserCheck } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";

import { useToast } from "@/hooks/use-toast";
import hubbleService from "@/services/hubble.service";
import { useGameStore } from '../store/gameStore';
import dsLogo from '../assets/Digital_Summit_24_Logo_Dark.svg';
import { SocketContext } from '../context/SocketContext';

// Schema for Admin Login (Static Credentials)
const adminSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

// Schema for User Login (Username & Room Code)
const userSchema = z.object({
  username: z.string().min(1, "Username is required"),
  roomCode: z.string().min(1, "Room Code is required"),
});

// PRESERVED: Original login schema
const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  rememberMe: z.boolean().optional(),
});

interface LoginFormProps {
  adminOnly?: boolean;
}

export default function LoginForm({ adminOnly = false }: LoginFormProps) {
  const location = useLocation();
  const isAdminOnly = adminOnly || location.pathname === "/create";
  const [activeTab, setActiveTab] = useState<"admin" | "user">("admin");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [useLegacyHubble, setUseLegacyHubble] = useState(false);

  const navigate = useNavigate();
  const { toast } = useToast();
  const socket = useContext(SocketContext);

  // Admin Form hook
  const {
    register: registerAdmin,
    handleSubmit: handleAdminSubmit,
    formState: { errors: adminErrors },
  } = useForm<z.infer<typeof adminSchema>>({
    resolver: zodResolver(adminSchema),
    defaultValues: {
      username: "admin",
      password: "",
    },
  });

  // User Form hook
  const {
    register: registerUser,
    handleSubmit: handleUserSubmit,
    formState: { errors: userErrors },
  } = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      username: "",
      roomCode: "",
    },
  });

  // PRESERVED: Original Hubble login form hook
  const {
    register: registerLegacy,
    handleSubmit: handleLegacySubmit,
    formState: { errors: legacyErrors },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
      rememberMe: false,
    },
  });

  // PRESERVED: Original Hubble SSO login handler
  const handleHubbleLogin = async (data: any) => {
    setIsLoading(true);
    try {
      const response = await hubbleService.post.authHubbleLogin(data);
      if (
        response.status === 200 &&
        response.data.message === "Successfully logged in!"
      ) {
        const decodedToken: { firstName: string; profilePic: string } = jwtDecode(
          response.data.token
        );
        const firstName = decodedToken.firstName || data.username;
        const profilePic = decodedToken.profilePic;
        localStorage.setItem(
          "userData",
          JSON.stringify({ username: firstName, profilePic })
        );
        toast({
          title: "Login successful!",
          description: "You have been successfully logged in.",
          duration: 2000,
        });
        localStorage.setItem("userId", data.username);
        localStorage.setItem("userName", firstName);
        useGameStore.getState().setIsAuthenticated(true);
        navigate("/create");
      } else {
        toast({
          title: "Login failed",
          description: "Please check your username and password.",
          variant: "destructive",
          duration: 2000,
        });
      }
    } catch (error) {
      console.error("Error during login:", error);
      toast({
        title: "An error occurred",
        description: "Please try again later.",
        variant: "destructive",
        duration: 3000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 1) Admin Login: username:admin, password:Miracle@123
  const onAdminSubmit = (data: z.infer<typeof adminSchema>) => {
    setIsLoading(true);
    if (data.username === "admin" && data.password === "Miracle@123") {
      localStorage.setItem(
        "userData",
        JSON.stringify({ username: "admin", profilePic: "" })
      );
      localStorage.setItem("userId", "admin");
      localStorage.setItem("userName", "admin");
      useGameStore.getState().setIsAuthenticated(true);
      useGameStore.getState().setIsAdmin(true);
      toast({
        title: "Login successful!",
        description: "You have been successfully logged in as Admin.",
        duration: 2000,
      });
      setIsLoading(false);
      navigate("/create");
    } else {
      setIsLoading(false);
      toast({
        title: "Login failed",
        description: "Invalid admin username or password.",
        variant: "destructive",
        duration: 3000,
      });
    }
  };

  // 2) User Login: username: <user fills>, Room Code: <user types>
  const onUserSubmit = (data: z.infer<typeof userSchema>) => {
    const cleanUsername = data.username.trim();
    const cleanRoomCode = data.roomCode.trim();

    if (!cleanUsername || !cleanRoomCode) {
      toast({
        title: "Missing fields",
        description: "Please provide both Username and Room Code.",
        variant: "destructive",
      });
      return;
    }

    if (!socket) {
      toast({
        title: "Connection Error",
        description: "Socket connection is not ready. Please try again in a moment.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    const playerId = Math.floor(100000 + Math.random() * 900000);
    const email = `${cleanUsername.toLowerCase().replace(/\s+/g, "")}@quiz.com`;

    socket.emit(
      "join-game",
      {
        gameId: cleanRoomCode,
        playerId,
        playerName: cleanUsername,
        email,
      },
      (response: { success: boolean; error?: string }) => {
        setIsLoading(false);
        if (response.success) {
          [
            "gameId", "currentPlayerName", "currentPlayerId", "currentLocalQuestion",
            "localTimerVaue", "localSelectedAnswer", "localIsAnswerlocked",
            "localIsLastQuestion", "gameStatus", "gameStarted"
          ].forEach((key) => localStorage.removeItem(key));
          localStorage.setItem("gameId", cleanRoomCode);
          localStorage.setItem("currentPlayerName", cleanUsername);
          localStorage.setItem("currentPlayerId", playerId.toString());
          useGameStore.getState().setPlayerName(cleanUsername);
          useGameStore.getState().setPlayerId(playerId.toString());
          useGameStore.getState().setIsAdmin(false);

          toast({
            title: "Joined Quiz!",
            description: `Welcome, ${cleanUsername}!`,
            duration: 2000,
          });
          navigate(`/play/${cleanRoomCode}`);
        } else {
          toast({
            title: "Failed to join quiz",
            description: response.error || "Room not found or username already in use.",
            variant: "destructive",
            duration: 3000,
          });
        }
      }
    );
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="flex justify-center items-center h-full">
      <div className="relative bg-white p-6 sm:p-8 rounded-lg shadow-lg w-full max-w-[90%] sm:max-w-md">
        <div className="flex justify-center mb-4">
          <img src={dsLogo} width={100} alt="Digital Summit" />
        </div>

        {/* Tab Switcher: Admin / User (Hidden on /create or when adminOnly is true) */}
        {!isAdminOnly && (
          <div className="flex rounded-lg bg-gray-100 p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setActiveTab("admin");
                setUseLegacyHubble(false);
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-semibold rounded-md transition-all ${
                activeTab === "admin"
                  ? "bg-[#2368A0] text-white shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Admin Login
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("user");
                setUseLegacyHubble(false);
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-semibold rounded-md transition-all ${
                activeTab === "user"
                  ? "bg-[#2368A0] text-white shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <UserCheck className="w-4 h-4" />
              User Login
            </button>
          </div>
        )}

        <h2 className="text-2xl font-bold text-miracle-darkBlue mb-4 text-center">
          {activeTab === "admin" ? (useLegacyHubble ? "HUBBLE SSO SIGN IN" : "ADMIN SIGN IN") : "USER QUIZ LOGIN"}
        </h2>

        {/* ADMIN LOGIN FLOW */}
        {activeTab === "admin" && !useLegacyHubble && (
          <form onSubmit={handleAdminSubmit(onAdminSubmit)} className="space-y-4">
            <div className="space-y-2 relative">
              <Label htmlFor="admin-username" className="text-sm">
                Username
              </Label>
              <div className="relative">
                <UserRound className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  id="admin-username"
                  placeholder="admin"
                  className="pl-10 text-sm"
                  {...registerAdmin("username")}
                />
              </div>
              {adminErrors.username && (
                <p className="text-red-500 text-xs mt-1">
                  {adminErrors.username.message}
                </p>
              )}
            </div>

            <div className="space-y-2 relative">
              <Label htmlFor="admin-password" className="text-sm">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Miracle@123"
                  className="pl-10 pr-10 text-sm"
                  {...registerAdmin("password")}
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {adminErrors.password && (
                <p className="text-red-500 text-xs mt-1">
                  {adminErrors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full bg-[#2368A0] hover:bg-[#2368A0]/90 text-sm py-2 mt-2"
              disabled={isLoading}
            >
              {isLoading ? "Signing in..." : "Login as Admin"}
            </Button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setUseLegacyHubble(true)}
                className="text-xs text-[#2368A0] hover:underline"
              >
                Sign in with Hubble SSO
              </button>
            </div>
          </form>
        )}

        {/* PRESERVED: LEGACY HUBBLE SSO ADMIN LOGIN */}
        {activeTab === "admin" && useLegacyHubble && (
          <form onSubmit={handleLegacySubmit(handleHubbleLogin)} className="space-y-4">
            <div className="space-y-2 relative">
              <Label htmlFor="legacy-username" className="text-sm">
                Hubble Username
              </Label>
              <div className="relative">
                <UserRound className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  id="legacy-username"
                  placeholder="Hubble Username"
                  className="pl-10 text-sm"
                  {...registerLegacy("username")}
                />
              </div>
              {legacyErrors.username && (
                <p className="text-red-500 text-xs mt-1">
                  {legacyErrors.username.message}
                </p>
              )}
            </div>

            <div className="space-y-2 relative">
              <Label htmlFor="legacy-password" className="text-sm">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  id="legacy-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  className="pl-10 pr-10 text-sm"
                  {...registerLegacy("password")}
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {legacyErrors.password && (
                <p className="text-red-500 text-xs mt-1">
                  {legacyErrors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full bg-[#2368A0] hover:bg-[#2368A0]/90 text-sm py-2 mt-2"
              disabled={isLoading}
            >
              {isLoading ? "Signing in via Hubble..." : "Sign in with Hubble"}
            </Button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setUseLegacyHubble(false)}
                className="text-xs text-[#2368A0] hover:underline"
              >
                Back to Standard Admin Login
              </button>
            </div>
          </form>
        )}

        {/* USER LOGIN FLOW */}
        {activeTab === "user" && (
          <form onSubmit={handleUserSubmit(onUserSubmit)} className="space-y-4">
            <div className="space-y-2 relative">
              <Label htmlFor="user-username" className="text-sm">
                Username
              </Label>
              <div className="relative">
                <UserRound className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  id="user-username"
                  placeholder="Enter your username"
                  className="pl-10 text-sm"
                  {...registerUser("username")}
                />
              </div>
              {userErrors.username && (
                <p className="text-red-500 text-xs mt-1">
                  {userErrors.username.message}
                </p>
              )}
            </div>

            <div className="space-y-2 relative">
              <Label htmlFor="user-roomCode" className="text-sm">
                Room Code
              </Label>
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  id="user-roomCode"
                  placeholder="Enter Room Code"
                  className="pl-10 text-sm uppercase"
                  {...registerUser("roomCode")}
                />
              </div>
              {userErrors.roomCode && (
                <p className="text-red-500 text-xs mt-1">
                  {userErrors.roomCode.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full bg-[#2368A0] hover:bg-[#2368A0]/90 text-sm py-2 mt-2"
              disabled={isLoading}
            >
              {isLoading ? "Joining Room..." : "Join Quiz"}
            </Button>
          </form>
        )}

        <div className="mt-6 sm:mt-8 text-center text-[10px] xs:text-xs sm:text-sm text-gray-600">
          &copy; {new Date().getFullYear()} Miracle Software Systems, Inc.
        </div>
      </div>
    </div>
  );
}