import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useLogin, useCurrentUser } from "@/hooks/use-auth";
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
import { Loader2, LogIn, Sparkles } from "lucide-react";

export const Route = createFileRoute("/login")({
	component: LoginPage,
});

function LoginPage() {
	const navigate = useNavigate();
	const login = useLogin();
	const { isAuthenticated } = useCurrentUser();

	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");

	// Redirect to home if already authenticated
	useEffect(() => {
		if (isAuthenticated) {
			navigate({ to: "/" });
		}
	}, [isAuthenticated, navigate]);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		login.mutate(
			{ email, password },
			{
				onSuccess: () => {
					navigate({ to: "/" });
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
							Welcome Back
						</CardTitle>
					</div>
					<CardDescription className="text-center">
						Sign in to continue optimizing your Etsy listings
					</CardDescription>
				</CardHeader>

				<form onSubmit={handleSubmit}>
					<CardContent className="space-y-4">
						{login.error && (
							<Alert variant="destructive">
								<AlertDescription>{login.error.message}</AlertDescription>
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
								disabled={login.isPending}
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
								disabled={login.isPending}
							/>
						</div>
					</CardContent>

					<CardFooter className="flex flex-col space-y-4 pt-2">
						<Button
							type="submit"
							className="w-full"
							disabled={login.isPending}
						>
							{login.isPending ? (
								<>
									<Loader2 className="w-4 h-4 mr-2 animate-spin" />
									Signing in...
								</>
							) : (
								<>
									<LogIn className="w-4 h-4 mr-2" />
									Sign In
								</>
							)}
						</Button>

						<div className="text-sm text-center text-muted-foreground">
							Don't have an account?{" "}
							<button
								type="button"
								onClick={() => navigate({ to: "/signup" })}
								className="text-purple-600 hover:underline font-medium"
							>
								Sign up
							</button>
						</div>
					</CardFooter>
				</form>
			</Card>
		</div>
	);
}
