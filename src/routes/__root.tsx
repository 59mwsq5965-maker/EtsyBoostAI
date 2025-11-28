import { ErrorBoundary } from "@/components/ErrorBoundary";
import { FloatingBanner } from "@/components/FloatingBanner";
import { Outlet, createRootRoute, Link } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { useCurrentUser, useLogout } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { User, LogOut, Sparkles, CreditCard, AlertTriangle, Home } from "lucide-react";

export const Route = createRootRoute({
	component: Root,
	notFoundComponent: () => (
		<div className="flex-1 flex items-center justify-center">
			<div className="text-center space-y-6 px-4">
				<div className="flex justify-center">
					<AlertTriangle className="w-16 h-16 text-red-500" />
				</div>
				<div>
					<h1 className="text-4xl font-bold mb-2">404</h1>
					<p className="text-xl text-muted-foreground mb-2">Page Not Found</p>
					<p className="text-muted-foreground">
						Sorry, the page you're looking for doesn't exist.
					</p>
				</div>
				<Button asChild>
					<Link to="/" className="gap-2">
						<Home className="w-4 h-4" />
						Back to Home
					</Link>
				</Button>
			</div>
		</div>
	),
});

function Root() {
	const { data: user, isAuthenticated } = useCurrentUser();
	const { logout } = useLogout();

	return (
		<div className="flex flex-col min-h-screen">
			{/* Header */}
			<header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
				<div className="container mx-auto px-4 h-16 flex items-center justify-between">
					<div className="flex items-center gap-6">
						<Link to="/" className="flex items-center gap-2">
							<Sparkles className="w-6 h-6 text-purple-600" />
							<span className="font-bold text-lg">Etsy Optimizer</span>
						</Link>
						<Link
							to="/pricing"
							className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
						>
							<CreditCard className="w-4 h-4" />
							Pricing
						</Link>
					</div>

					<div className="flex items-center gap-4">
						{isAuthenticated && user ? (
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button variant="outline" className="gap-2">
										<User className="w-4 h-4" />
										{user.email}
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end">
									<DropdownMenuLabel>My Account</DropdownMenuLabel>
									<DropdownMenuSeparator />
									<DropdownMenuItem onClick={logout}>
										<LogOut className="w-4 h-4 mr-2" />
										Sign Out
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						) : (
							<div className="flex items-center gap-2">
								<Button variant="ghost" asChild>
									<Link to="/login">Sign In</Link>
								</Button>
								<Button asChild>
									<Link to="/signup">Sign Up</Link>
								</Button>
							</div>
						)}
					</div>
				</div>
			</header>

			<ErrorBoundary tagName="main" className="flex-1">
				<Outlet />
			</ErrorBoundary>
			<TanStackRouterDevtools position="bottom-right" />
			<FloatingBanner position="bottom-left" />
		</div>
	);
}
