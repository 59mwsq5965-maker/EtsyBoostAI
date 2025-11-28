import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSignUp, useCurrentUser } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useState, useEffect } from "react";
import { Loader2, UserPlus, Sparkles } from "lucide-react";

export const Route = createFileRoute("/signup")({
	component: SignUpPage,
});

function SignUpPage() {
	const navigate = useNavigate();
	const signUp = useSignUp();
	const { isAuthenticated } = useCurrentUser();

	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");

	// Redirect to home if already authenticated
	useEffect(() => {
		if (isAuthenticated) {
			navigate({ to: "/" });
		}
	}, [isAuthenticated, navigate]);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		signUp.mutate(
			{ email, password, confirmPassword },
			{
				onSuccess: () => {
					// After successful signup, redirect to login
					navigate({ to: "/login" });
				},
			},
		);
	};

	return (
		<div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 p-4">
			<Card className="w-full max-w-md shadow-lg">
				<CardHeader className="space-y-1">
					<div className="flex items-center gap-2 justify-center mb-2">
						<Sparkles className="w-6 h-6 text-purple-600" />
						<CardTitle className="text-2xl font-bold text-center">
							Create Account
						</CardTitle>
					</div>
					<CardDescription className="text-center">
						Start optimizing your Etsy listings today
					</CardDescription>
				</CardHeader>

				<form onSubmit={handleSubmit}>
					<CardContent className="space-y-4">
						{signUp.error && (
							<Alert variant="destructive">
								<AlertDescription>{signUp.error.message}</AlertDescription>
							</Alert>
						)}

						{signUp.isSuccess && (
							<Alert className="bg-green-50 border-green-200">
								<AlertDescription className="text-green-800">
									Account created successfully! Redirecting to login...
								</AlertDescription>
							</Alert>
						)}

						<div className="space-y-2">
							<Label htmlFor="email">Email</Label>
							<Input
								id="email"
								type="email"
								placeholder="you@example.com"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								required
								disabled={signUp.isPending}
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="password">Password</Label>
							<Input
								id="password"
								type="password"
								placeholder="••••••••"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								required
								disabled={signUp.isPending}
							/>
							<p className="text-xs text-muted-foreground">
								At least 8 characters with uppercase, lowercase, and number
							</p>
						</div>

						<div className="space-y-2">
							<Label htmlFor="confirmPassword">Confirm Password</Label>
							<Input
								id="confirmPassword"
								type="password"
								placeholder="••••••••"
								value={confirmPassword}
								onChange={(e) => setConfirmPassword(e.target.value)}
								required
								disabled={signUp.isPending}
							/>
						</div>
					</CardContent>

					<CardFooter className="flex flex-col space-y-4 pt-2">
						<Button
							type="submit"
							className="w-full"
							disabled={signUp.isPending}
						>
							{signUp.isPending ? (
								<>
									<Loader2 className="w-4 h-4 mr-2 animate-spin" />
									Creating account...
								</>
							) : (
								<>
									<UserPlus className="w-4 h-4 mr-2" />
									Create Account
								</>
							)}
						</Button>

						<div className="text-sm text-center text-muted-foreground">
							Already have an account?{" "}
							<button
								type="button"
								onClick={() => navigate({ to: "/login" })}
								className="text-purple-600 hover:underline font-medium"
							>
								Sign in
							</button>
						</div>
					</CardFooter>
				</form>
			</Card>
		</div>
	);
}
