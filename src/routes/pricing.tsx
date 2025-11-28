import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCurrentUser } from "@/hooks/use-auth";
import { useSubscription } from "@/hooks/use-subscription";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { useEffect } from "react";
import { CreditCard, Sparkles, CheckCircle, AlertCircle, Crown } from "lucide-react";

export const Route = createFileRoute("/pricing")({
	component: PricingPage,
});

function PricingPage() {
	const { data: user, isAuthenticated } = useCurrentUser();
	const { data: subscription, isPremium, isActive } = useSubscription();
	const navigate = useNavigate();

	useEffect(() => {
		// Redirect to signup if not authenticated
		if (!isAuthenticated) {
			navigate({ to: "/signup" });
		}
	}, [isAuthenticated, navigate]);

	const handleSubscribe = (planUrl: string) => {
		// Redirect to PayPal subscription page
		// When user completes payment, PayPal will redirect them back
		// You'll need to implement a webhook/IPN handler to update the database
		window.location.href = planUrl;
	};

	const currentTier = subscription?.tier || 'free';
	const currentStatus = subscription?.status || 'active';

	return (
		<div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 p-4">
			<Card className="w-full max-w-4xl shadow-lg">
				<CardHeader className="space-y-1">
					<div className="flex items-center gap-2 justify-center mb-2">
						<CreditCard className="w-6 h-6 text-purple-600" />
						<CardTitle className="text-2xl font-bold text-center">
							Pricing
						</CardTitle>
					</div>
					<CardDescription className="text-center">
						Unlock premium features for your Etsy listing optimization
					</CardDescription>
				</CardHeader>

				<CardContent className="space-y-6">
					{user && (
						<Alert className="bg-purple-50 border-purple-200">
							<Sparkles className="w-4 h-4 text-purple-600" />
							<AlertDescription className="text-purple-800">
								Subscribing as: <strong>{user.email}</strong>
							</AlertDescription>
						</Alert>
					)}

					{/* Current Subscription Status */}
					{isPremium && isActive && (
						<Alert className="bg-green-50 border-green-200">
							<CheckCircle className="w-4 h-4 text-green-600" />
							<AlertDescription className="text-green-800">
								<div className="flex items-center gap-2">
									<Crown className="w-4 h-4" />
									<span>
										You have an active <strong>{currentTier === 'monthly' ? 'Monthly' : 'Yearly'}</strong> subscription
									</span>
								</div>
								{subscription?.endDate && (
									<p className="text-xs mt-1">
										Valid until: {new Date(parseInt(subscription.endDate, 10) * 1000).toLocaleDateString()}
									</p>
								)}
							</AlertDescription>
						</Alert>
					)}

					{subscription && currentStatus === 'cancelled' && (
						<Alert className="bg-yellow-50 border-yellow-200">
							<AlertCircle className="w-4 h-4 text-yellow-600" />
							<AlertDescription className="text-yellow-800">
								Your subscription has been cancelled. You can still access premium features until{' '}
								{subscription.endDate && new Date(parseInt(subscription.endDate, 10) * 1000).toLocaleDateString()}.
							</AlertDescription>
						</Alert>
					)}

					{subscription && currentStatus === 'expired' && (
						<Alert className="bg-red-50 border-red-200">
							<AlertCircle className="w-4 h-4 text-red-600" />
							<AlertDescription className="text-red-800">
								Your subscription has expired. Subscribe again to regain access to premium features.
							</AlertDescription>
						</Alert>
					)}

					<div className="grid md:grid-cols-2 gap-6">
						{/* Monthly Plan */}
						<div className="bg-white rounded-lg p-6 border-2 border-purple-200 relative">
							<div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-purple-600 text-white px-3 py-1 rounded-full text-xs font-semibold">
								Most Popular
							</div>
							<h3 className="text-xl font-bold mb-2 text-center">Monthly Plan</h3>
							<div className="text-center mb-4">
								<div className="text-3xl font-bold text-purple-600">$9.99</div>
								<div className="text-sm text-muted-foreground">per month</div>
							</div>

							<ul className="space-y-3 text-sm mb-6">
								<li className="flex items-center gap-2">
									<Sparkles className="w-4 h-4 text-purple-600 flex-shrink-0" />
									Unlimited listing optimizations
								</li>
								<li className="flex items-center gap-2">
									<Sparkles className="w-4 h-4 text-purple-600 flex-shrink-0" />
									Advanced SEO analysis
								</li>
								<li className="flex items-center gap-2">
									<Sparkles className="w-4 h-4 text-purple-600 flex-shrink-0" />
									Priority support
								</li>
								<li className="flex items-center gap-2">
									<Sparkles className="w-4 h-4 text-purple-600 flex-shrink-0" />
									Export optimization reports
								</li>
								<li className="flex items-center gap-2">
									<Sparkles className="w-4 h-4 text-purple-600 flex-shrink-0" />
									Cancel anytime
								</li>
							</ul>

							<Button
								onClick={() =>
									handleSubscribe(
										"https://www.paypal.com/webapps/billing/plans/subscribe?plan_id=P-4N866828GW341201TNET65MI",
									)
								}
								className="w-full bg-purple-600 hover:bg-purple-700"
								disabled={currentTier === 'monthly' && isActive}
							>
								{currentTier === 'monthly' && isActive ? (
									<>
										<CheckCircle className="w-4 h-4 mr-2" />
										Current Plan
									</>
								) : (
									'Subscribe Monthly'
								)}
							</Button>
						</div>

						{/* Yearly Plan */}
						<div className="bg-white rounded-lg p-6 border-2 border-orange-200 relative">
							<div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-orange-600 text-white px-3 py-1 rounded-full text-xs font-semibold">
								Best Value
							</div>
							<h3 className="text-xl font-bold mb-2 text-center">Yearly Plan</h3>
							<div className="text-center mb-4">
								<div className="text-3xl font-bold text-orange-600">$99.99</div>
								<div className="text-sm text-muted-foreground">per year</div>
								<div className="text-xs text-green-600 font-semibold mt-1">
									Save 17% vs monthly
								</div>
							</div>

							<ul className="space-y-3 text-sm mb-6">
								<li className="flex items-center gap-2">
									<Sparkles className="w-4 h-4 text-orange-600 flex-shrink-0" />
									Unlimited listing optimizations
								</li>
								<li className="flex items-center gap-2">
									<Sparkles className="w-4 h-4 text-orange-600 flex-shrink-0" />
									Advanced SEO analysis
								</li>
								<li className="flex items-center gap-2">
									<Sparkles className="w-4 h-4 text-orange-600 flex-shrink-0" />
									Priority support
								</li>
								<li className="flex items-center gap-2">
									<Sparkles className="w-4 h-4 text-orange-600 flex-shrink-0" />
									Export optimization reports
								</li>
								<li className="flex items-center gap-2">
									<Sparkles className="w-4 h-4 text-orange-600 flex-shrink-0" />
									2 months free
								</li>
							</ul>

							<Button
								onClick={() =>
									handleSubscribe(
										"https://www.paypal.com/webapps/billing/plans/subscribe?plan_id=P-90397662H0170730GNET664I",
									)
								}
								className="w-full bg-orange-600 hover:bg-orange-700"
								disabled={currentTier === 'yearly' && isActive}
							>
								{currentTier === 'yearly' && isActive ? (
									<>
										<CheckCircle className="w-4 h-4 mr-2" />
										Current Plan
									</>
								) : (
									'Subscribe Yearly'
								)}
							</Button>
						</div>
					</div>

					<div className="space-y-2">
						<div className="text-center text-xs text-muted-foreground">
							Secure payment processing through PayPal. Cancel anytime from your PayPal account.
						</div>
						<Alert className="bg-blue-50 border-blue-200">
							<AlertCircle className="w-4 h-4 text-blue-600" />
							<AlertDescription className="text-blue-800 text-xs">
								<strong>Important:</strong> After completing your PayPal subscription, you'll need to manually update your subscription status in the database or implement PayPal webhooks to automatically activate premium features. The subscription status shown above is read from the database.
							</AlertDescription>
						</Alert>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
