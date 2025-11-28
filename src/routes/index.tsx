import { createFileRoute } from "@tanstack/react-router";
import { EtsyOptimizer } from "@/components/EtsyOptimizer";

export const Route = createFileRoute("/")({
	component: App,
});

function App() {
	return <EtsyOptimizer />;
}
