import { Link, createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Home } from "lucide-react";

export const Route = createFileRoute("/_not-found")({
	component: NotFound,
});

function NotFound() {
	return (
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
	);
}
