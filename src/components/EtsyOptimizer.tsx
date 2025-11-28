import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Copy, Lock, Sparkles, TrendingUp, Target, BarChart3, Info, Crown, DollarSign, Users } from "lucide-react";
import { useOptimizeListing, useMarketIntelligence, useListingScore, useBatchOptimizeListings, type OptimizedListing, type MarketIntelligenceResponse } from "@/hooks/use-etsy-optimizer";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useSubscription } from "@/hooks/use-subscription";
import { useCurrentUser } from "@/hooks/use-auth";
import { useNavigate } from "@tanstack/react-router";

const TONE_STYLES = [
	"Boho",
	"Minimalist",
	"Luxury",
	"Witchy",
	"Vintage",
	"Modern",
	"Rustic",
	"Elegant",
	"Playful",
	"Professional",
];

type ActivePage = "basic" | "batch" | "competitor" | "score" | "pricing";

export function EtsyOptimizer() {
	const { isPremium, data: subscription } = useSubscription();
	const { isAuthenticated } = useCurrentUser();
	const navigate = useNavigate();
	const [activePage, setActivePage] = useState<ActivePage>("basic");

	// Basic optimization state
	const [originalTitle, setOriginalTitle] = useState("");
	const [originalDescription, setOriginalDescription] = useState("");
	const [toneStyle, setToneStyle] = useState<string | undefined>(undefined);
	const [customInstructions, setCustomInstructions] = useState("");
	const [optimizedResult, setOptimizedResult] = useState<OptimizedListing | null>(null);

	// Batch optimization state
	const [batchListings, setBatchListings] = useState<Array<{ originalTitle: string; originalDescription: string }>>([
		{ originalTitle: "", originalDescription: "" },
	]);
	const [batchResults, setBatchResults] = useState<OptimizedListing[]>([]);

	// Market intelligence state
	const [userListingTitle, setUserListingTitle] = useState("");
	const [userListingDescription, setUserListingDescription] = useState("");
	const [marketIntelligence, setMarketIntelligence] = useState<MarketIntelligenceResponse | null>(null);

	// Listing score state
	const [scoreTitle, setScoreTitle] = useState("");
	const [scoreDescription, setScoreDescription] = useState("");
	const [scoreTags, setScoreTags] = useState("");
	const [scoreResult, setScoreResult] = useState<{
		titleScore: number;
		tagScore: number;
		descriptionScore: number;
		overallScore: number;
		suggestions: string[];
		optimizedTitle: string;
		optimizedTitleScore: number;
		optimizedDescription: string;
		optimizedDescriptionScore: number;
		optimizedTags: string[];
		optimizedTagsScore: number;
	} | null>(null);

	// Hooks
	const optimizeMutation = useOptimizeListing();
	const batchMutation = useBatchOptimizeListings();
	const marketIntelligenceMutation = useMarketIntelligence();
	const scoreMutation = useListingScore();

	const copyToClipboard = (text: string, label: string) => {
		navigator.clipboard.writeText(text);
		toast.success(`${label} copied to clipboard!`);
	};

	const handleSubscribe = (paypalUrl: string) => {
		if (!isAuthenticated) {
			toast.error("Please create an account or login before subscribing");
			navigate({ to: "/signup" });
			return;
		}
		window.location.href = paypalUrl;
	};

	const handleOptimize = () => {
		optimizeMutation.mutate(
			{
				originalTitle,
				originalDescription,
				toneStyle,
				customInstructions: customInstructions || undefined,
				isPremium
			},
			{
				onSuccess: (data) => {
					setOptimizedResult(data);
					toast.success("Listing optimized successfully!");
				},
				onError: () => {
					toast.error("Failed to optimize listing. Please try again.");
				},
			}
		);
	};

	const handleBatchOptimize = () => {
		if (!isPremium) {
			toast.error("Batch optimization is a premium feature. Please upgrade!");
			return;
		}

		batchMutation.mutate(
			{
				listings: batchListings,
				toneStyle,
				customInstructions: customInstructions || undefined
			},
			{
				onSuccess: (data) => {
					setBatchResults(data.optimizedListings);
					toast.success(`${data.optimizedListings.length} listings optimized!`);
				},
				onError: () => {
					toast.error("Failed to optimize listings. Please try again.");
				},
			}
		);
	};

	const handleMarketIntelligence = () => {
		if (!isPremium) {
			toast.error("Market Intelligence is a premium feature. Please upgrade!");
			return;
		}

		marketIntelligenceMutation.mutate(
			{ userTitle: userListingTitle, userDescription: userListingDescription },
			{
				onSuccess: (data) => {
					setMarketIntelligence(data);
					toast.success("Market intelligence analysis complete!");
				},
				onError: () => {
					toast.error("Failed to analyze market. Please try again.");
				},
			}
		);
	};

	const handleListingScore = () => {
		if (!isPremium) {
			toast.error("Listing score is a premium feature. Please upgrade!");
			return;
		}

		const tagsArray = scoreTags.split(",").map((t) => t.trim()).filter((t) => t);
		scoreMutation.mutate(
			{ title: scoreTitle, description: scoreDescription, tags: tagsArray },
			{
				onSuccess: (data) => {
					setScoreResult(data);
					toast.success("Listing scored successfully!");
				},
				onError: () => {
					toast.error("Failed to score listing. Please try again.");
				},
			}
		);
	};

	const addBatchListing = () => {
		if (batchListings.length >= 10) {
			toast.error("Maximum 10 listings per batch");
			return;
		}
		setBatchListings([...batchListings, { originalTitle: "", originalDescription: "" }]);
	};

	const removeBatchListing = (index: number) => {
		setBatchListings(batchListings.filter((_, i) => i !== index));
	};

	const PremiumBadge = () => (
		<Badge variant="default" className="ml-2 bg-gradient-to-r from-amber-500 to-amber-600">
			<Crown className="w-3 h-3 mr-1" /> Premium
		</Badge>
	);

	const FeatureLock = ({ children, className }: { children: React.ReactNode; className?: string }) => {
		if (isPremium) return <>{children}</>;
		return (
			<div className={cn("relative", className)}>
				<div className="absolute inset-0 bg-black/5 backdrop-blur-[2px] z-10 rounded-lg flex items-center justify-center">
					<div className="text-center">
						<Lock className="w-12 h-12 mx-auto mb-2 text-amber-600" />
						<Button onClick={() => setActivePage("pricing")} variant="default" className="bg-gradient-to-r from-amber-500 to-amber-600">
							Upgrade to Premium
						</Button>
					</div>
				</div>
				<div className="opacity-40 pointer-events-none">{children}</div>
			</div>
		);
	};

	const menuItems = [
		{ id: "basic" as const, icon: Target, label: "Basic Optimizer", description: "Optimize single listings with AI-powered SEO", locked: false },
		{ id: "batch" as const, icon: TrendingUp, label: "Batch Optimizer", description: "Optimize up to 10 listings at once", locked: !isPremium },
		{ id: "competitor" as const, icon: Users, label: "Market Intelligence", description: "Get market insights and keyword gaps", locked: !isPremium },
		{ id: "score" as const, icon: BarChart3, label: "Listing Score", description: "Get detailed SEO scores and audit", locked: !isPremium },
		{ id: "pricing" as const, icon: DollarSign, label: "Pricing", description: "View plans and upgrade options", locked: false },
	];

	return (
		<TooltipProvider>
			<div className="min-h-screen bg-gradient-to-br from-blue-100 via-blue-50 to-blue-100">
				{/* Header */}
				<header className="bg-white border-b border-gray-200 shadow-sm">
					<div className="container mx-auto px-4 py-4 sm:py-6">
						<div className="flex items-center justify-between">
							<div className="flex items-center gap-2">
								<Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-amber-500" />
								<h1 className="text-xl sm:text-2xl md:text-3xl font-bold">Etsy Listing Optimizer</h1>
							</div>
							<div>
								{isPremium ? (
									<Badge variant="default" className="bg-gradient-to-r from-amber-500 to-amber-600 text-xs sm:text-sm px-2 sm:px-3 py-1">
										<Crown className="w-3 h-3 mr-1" />
										Premium {subscription?.tier === "yearly" ? "Yearly" : "Monthly"}
									</Badge>
								) : (
									<Badge variant="outline" className="text-xs sm:text-sm px-2 sm:px-3 py-1">Free Tier</Badge>
								)}
							</div>
						</div>
					</div>
				</header>

				<div className="container mx-auto px-4 py-6">
					<div className="flex flex-col lg:flex-row gap-6">
						{/* Sidebar Navigation */}
						<aside className="lg:w-64 flex-shrink-0">
							<Card className="sticky top-6">
								<CardHeader className="pb-3">
									<CardTitle className="text-base">Navigation</CardTitle>
								</CardHeader>
								<CardContent className="p-0">
									<nav className="space-y-1">
										{menuItems.map((item) => (
											<button
												key={item.id}
												onClick={() => {
													if (item.locked) {
														toast.error("This is a premium feature. Please upgrade!");
													} else {
														setActivePage(item.id);
													}
												}}
												className={cn(
													"w-full text-left px-4 py-3 flex items-start gap-3 transition-colors",
													activePage === item.id
														? "bg-blue-50 border-l-4 border-blue-500"
														: "hover:bg-gray-50 border-l-4 border-transparent",
													item.locked && "opacity-60"
												)}
											>
												<item.icon className="w-5 h-5 mt-0.5 flex-shrink-0" />
												<div className="flex-1 min-w-0">
													<div className="flex items-center gap-2">
														<span className="font-medium text-sm">{item.label}</span>
														{item.locked && <Lock className="w-3 h-3 flex-shrink-0" />}
													</div>
													<p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
												</div>
											</button>
										))}
									</nav>
								</CardContent>
							</Card>
						</aside>

						{/* Main Content */}
						<main className="flex-1 min-w-0">
							{/* Basic Optimization Page */}
							{activePage === "basic" && (
								<div className="space-y-6">
									<div>
										<h2 className="text-2xl sm:text-3xl font-bold mb-2">Basic Listing Optimizer</h2>
										<p className="text-muted-foreground">Transform your Etsy listings with AI-powered SEO optimization. Get optimized titles, descriptions, keywords, and tags in seconds.</p>
									</div>

									<Card>
										<CardHeader className="p-4 sm:p-6">
											<CardTitle className="flex items-center gap-2 text-base sm:text-lg md:text-xl">
												<Sparkles className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
												<span className="flex-1">Product Listing Input</span>
												<Tooltip>
													<TooltipTrigger>
														<Info className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground flex-shrink-0" />
													</TooltipTrigger>
													<TooltipContent className="max-w-[280px] sm:max-w-xs">
														<p>Paste your existing product title and description to get AI-optimized versions with SEO keywords and tags.</p>
													</TooltipContent>
												</Tooltip>
											</CardTitle>
											<CardDescription className="text-xs sm:text-sm">Enter your existing listing details</CardDescription>
										</CardHeader>
										<CardContent className="space-y-4 p-4 sm:p-6">
											<div className="space-y-2">
												<Label htmlFor="original-title" className="text-sm sm:text-base">Original Product Title</Label>
												<Input
													id="original-title"
													placeholder="e.g., Handmade ceramic mug"
													value={originalTitle}
													onChange={(e) => setOriginalTitle(e.target.value)}
													maxLength={140}
													className="text-sm sm:text-base min-h-[44px]"
												/>
												<p className="text-xs text-muted-foreground">{originalTitle.length}/140 characters</p>
											</div>

											<div className="space-y-2">
												<Label htmlFor="original-description" className="text-sm sm:text-base">Original Product Description</Label>
												<Textarea
													id="original-description"
													placeholder="Describe your product..."
													value={originalDescription}
													onChange={(e) => setOriginalDescription(e.target.value)}
													rows={6}
													className="text-sm sm:text-base min-h-[120px]"
												/>
											</div>

											<div className="space-y-2">
												<Label htmlFor="tone-style">
													Tone/Style Preset <PremiumBadge />
												</Label>
												<Select value={toneStyle} onValueChange={setToneStyle} disabled={!isPremium}>
													<SelectTrigger id="tone-style" className={!isPremium ? "cursor-not-allowed opacity-60" : ""}>
														<SelectValue placeholder={!isPremium ? "Premium feature - upgrade to unlock" : "Select a style (optional)"} />
													</SelectTrigger>
													<SelectContent>
														<SelectItem value="none">Default</SelectItem>
														{TONE_STYLES.map((style) => (
															<SelectItem key={style} value={style}>
																{style}
															</SelectItem>
														))}
													</SelectContent>
												</Select>
												{!isPremium && (
													<p className="text-xs text-muted-foreground flex items-center gap-1">
														<Lock className="w-3 h-3" />
														Upgrade to premium to use tone/style presets
													</p>
												)}
											</div>

											<div className="space-y-2">
												<Label htmlFor="custom-instructions">
													Custom Instructions <PremiumBadge />
												</Label>
												<Textarea
													id="custom-instructions"
													placeholder={!isPremium ? "Premium feature - upgrade to unlock" : "Add any specific instructions for the AI (optional)..."}
													value={customInstructions}
													onChange={(e) => setCustomInstructions(e.target.value)}
													rows={3}
													disabled={!isPremium}
													className={cn("text-sm sm:text-base min-h-[80px]", !isPremium && "cursor-not-allowed opacity-60")}
												/>
												{!isPremium && (
													<p className="text-xs text-muted-foreground flex items-center gap-1">
														<Lock className="w-3 h-3" />
														Upgrade to premium to add custom instructions
													</p>
												)}
											</div>

											<Button
												onClick={handleOptimize}
												disabled={!originalTitle.trim() || !originalDescription.trim() || optimizeMutation.isPending}
												className="w-full min-h-[44px] text-sm sm:text-base"
												size="lg"
											>
												{optimizeMutation.isPending ? "Optimizing..." : "Optimize Listing"}
											</Button>
										</CardContent>
									</Card>

									{optimizeMutation.isPending && (
										<Card>
											<CardContent className="pt-6">
												<div className="space-y-2">
													<div className="flex items-center justify-between">
														<span className="text-sm font-medium">Generating optimized content...</span>
														<Sparkles className="w-4 h-4 animate-pulse text-amber-500" />
													</div>
													<Progress value={undefined} className="w-full" />
												</div>
											</CardContent>
										</Card>
									)}

									{optimizedResult && (
										<div className="space-y-4">
											<h3 className="text-lg sm:text-xl font-semibold px-1">Optimized Results</h3>

											<Card>
												<CardHeader className="p-4 sm:p-6">
													<CardTitle className="text-sm sm:text-base flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
														<span>Optimized Title</span>
														<Button
															variant="outline"
															size="sm"
															onClick={() => copyToClipboard(optimizedResult.optimizedTitle, "Title")}
															className="min-h-[36px] w-full sm:w-auto"
														>
															<Copy className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
															Copy
														</Button>
													</CardTitle>
												</CardHeader>
												<CardContent className="p-4 sm:p-6">
													<p className="text-sm sm:text-base md:text-lg break-words">{optimizedResult.optimizedTitle}</p>
													<p className="text-xs text-muted-foreground mt-2">{optimizedResult.optimizedTitle.length}/140 characters</p>
												</CardContent>
											</Card>

											<Card>
												<CardHeader className="p-4 sm:p-6">
													<CardTitle className="text-sm sm:text-base flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
														<span>Optimized Description</span>
														<Button
															variant="outline"
															size="sm"
															onClick={() => copyToClipboard(optimizedResult.optimizedDescription, "Description")}
															className="min-h-[36px] w-full sm:w-auto"
														>
															<Copy className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
															Copy
														</Button>
													</CardTitle>
												</CardHeader>
												<CardContent className="p-4 sm:p-6">
													<p className="whitespace-pre-wrap text-sm sm:text-base break-words">{optimizedResult.optimizedDescription}</p>
												</CardContent>
											</Card>

											<Card>
												<CardHeader className="p-4 sm:p-6">
													<CardTitle className="text-sm sm:text-base flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
														<span>SEO Keywords ({optimizedResult.keywords.length})</span>
														<Button
															variant="outline"
															size="sm"
															onClick={() => copyToClipboard(optimizedResult.keywords.join(", "), "Keywords")}
															className="min-h-[36px] w-full sm:w-auto"
														>
															<Copy className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
															Copy
														</Button>
													</CardTitle>
												</CardHeader>
												<CardContent className="p-4 sm:p-6">
													<div className="flex flex-wrap gap-1.5 sm:gap-2">
														{optimizedResult.keywords.map((keyword, index) => (
															<Badge key={index} variant="secondary" className="text-xs sm:text-sm break-words">
																{keyword}
															</Badge>
														))}
													</div>
												</CardContent>
											</Card>

											<Card>
												<CardHeader className="p-4 sm:p-6">
													<CardTitle className="text-sm sm:text-base flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
														<span>Etsy Tags ({optimizedResult.tags.length}/13)</span>
														<Button
															variant="outline"
															size="sm"
															onClick={() => copyToClipboard(optimizedResult.tags.join(", "), "Tags")}
															className="min-h-[36px] w-full sm:w-auto"
														>
															<Copy className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
															Copy
														</Button>
													</CardTitle>
												</CardHeader>
												<CardContent className="p-4 sm:p-6">
													<div className="flex flex-wrap gap-1.5 sm:gap-2">
														{optimizedResult.tags.map((tag, index) => (
															<Badge key={index} variant="outline" className="text-xs sm:text-sm break-words">
																{tag}
															</Badge>
														))}
													</div>
												</CardContent>
											</Card>
										</div>
									)}
								</div>
							)}

							{/* Batch Optimization Page */}
							{activePage === "batch" && (
								<div className="space-y-6">
									<div>
										<h2 className="text-2xl sm:text-3xl font-bold mb-2">Batch Listing Optimizer</h2>
										<p className="text-muted-foreground">Optimize up to 10 Etsy listings at once. Save time and maintain consistency across your entire shop with bulk optimization.</p>
									</div>

									<FeatureLock>
										<Card>
											<CardHeader>
												<CardTitle className="flex items-center gap-2">
													<TrendingUp className="w-5 h-5" />
													Batch Listing Optimization
													<PremiumBadge />
												</CardTitle>
												<CardDescription>Optimize up to 10 listings at once</CardDescription>
											</CardHeader>
											<CardContent className="space-y-4">
												{batchListings.map((listing, index) => (
													<div key={`batch-listing-${index}`} className="p-4 border rounded-lg space-y-3">
														<div className="flex items-center justify-between">
															<h4 className="font-semibold">Listing {index + 1}</h4>
															{batchListings.length > 1 && (
																<Button variant="ghost" size="sm" onClick={() => removeBatchListing(index)}>
																	Remove
																</Button>
															)}
														</div>
														<Input
															placeholder="Product title..."
															value={listing.originalTitle}
															onChange={(e) => {
																const newListings = [...batchListings];
																newListings[index] = { ...newListings[index], originalTitle: e.target.value };
																setBatchListings(newListings);
															}}
														/>
														<Textarea
															placeholder="Product description..."
															value={listing.originalDescription}
															onChange={(e) => {
																const newListings = [...batchListings];
																newListings[index] = { ...newListings[index], originalDescription: e.target.value };
																setBatchListings(newListings);
															}}
															rows={3}
														/>
													</div>
												))}

												<div className="flex gap-2">
													<Button variant="outline" onClick={addBatchListing} className="flex-1">
														Add Listing ({batchListings.length}/10)
													</Button>
													<Button onClick={handleBatchOptimize} disabled={batchMutation.isPending} className="flex-1">
														{batchMutation.isPending ? "Processing..." : "Optimize All"}
													</Button>
												</div>
											</CardContent>
										</Card>

										{batchResults.length > 0 && (
											<div className="space-y-4">
												<h3 className="text-xl font-semibold">Batch Results</h3>
												{batchResults.map((result, index) => (
													<Card key={index}>
														<CardHeader>
															<CardTitle className="text-base">Listing {index + 1}</CardTitle>
														</CardHeader>
														<CardContent className="space-y-3">
															<div>
																<p className="text-sm font-medium mb-1">Title:</p>
																<p className="text-sm">{result.optimizedTitle}</p>
															</div>
															<div className="flex flex-wrap gap-1">
																{result.tags.map((tag, i) => (
																	<Badge key={i} variant="secondary" className="text-xs">
																		{tag}
																	</Badge>
																))}
															</div>
															<Button variant="outline" size="sm" onClick={() => copyToClipboard(JSON.stringify(result, null, 2), `Listing ${index + 1}`)}>
																<Copy className="w-3 h-3 mr-1" />
																Copy All
															</Button>
														</CardContent>
													</Card>
												))}
											</div>
										)}
									</FeatureLock>
								</div>
							)}

							{/* Market Intelligence Page */}
							{activePage === "competitor" && (
								<div className="space-y-6">
									<div>
										<h2 className="text-2xl sm:text-3xl font-bold mb-2">Market Intelligence</h2>
										<p className="text-muted-foreground">Get comprehensive market insights, keyword gap analysis, and strategic recommendations to dominate your niche.</p>
									</div>

									<FeatureLock>
										<Card>
											<CardHeader>
												<CardTitle className="flex items-center gap-2">
													<Target className="w-5 h-5" />
													Market Intelligence Analysis
													<PremiumBadge />
												</CardTitle>
												<CardDescription>Enter your listing to receive market insights and strategic recommendations</CardDescription>
											</CardHeader>
											<CardContent className="space-y-4">
												<div className="space-y-2">
													<Label htmlFor="user-listing-title">Your Listing Title</Label>
													<Input
														id="user-listing-title"
														placeholder="Enter your product title..."
														value={userListingTitle}
														onChange={(e) => setUserListingTitle(e.target.value)}
													/>
												</div>

												<div className="space-y-2">
													<Label htmlFor="user-listing-description">Your Listing Description</Label>
													<Textarea
														id="user-listing-description"
														placeholder="Enter your product description..."
														value={userListingDescription}
														onChange={(e) => setUserListingDescription(e.target.value)}
														rows={4}
													/>
												</div>

												<Button
													onClick={handleMarketIntelligence}
													disabled={!userListingTitle.trim() || !userListingDescription.trim() || marketIntelligenceMutation.isPending}
													className="w-full"
												>
													{marketIntelligenceMutation.isPending ? "Analyzing Market..." : "Analyze Market & Get Insights"}
												</Button>
											</CardContent>
										</Card>

										{marketIntelligence && (
											<div className="space-y-4">
												{/* Market Overview */}
												<Card>
													<CardHeader>
														<CardTitle className="text-base">Market Overview</CardTitle>
													</CardHeader>
													<CardContent className="space-y-3">
														<div>
															<p className="text-xs font-medium text-muted-foreground mb-1">Category</p>
															<Badge variant="secondary" className="text-sm">{marketIntelligence.marketCategory}</Badge>
														</div>
														<div>
															<p className="text-xs font-medium text-muted-foreground mb-1">Target Audience</p>
															<p className="text-sm">{marketIntelligence.targetAudience}</p>
														</div>
														<div>
															<p className="text-xs font-medium text-muted-foreground mb-1">Recommended Price Range</p>
															<p className="text-sm font-semibold text-green-600">{marketIntelligence.priceRange}</p>
														</div>
													</CardContent>
												</Card>

												{/* Keyword Gap Analysis */}
												<Card>
													<CardHeader>
														<CardTitle className="text-base">Keyword Gap Analysis</CardTitle>
														<CardDescription>High-opportunity keywords you're missing</CardDescription>
													</CardHeader>
													<CardContent>
														<div className="space-y-3">
															{marketIntelligence.keywordGaps.map((gap, index) => (
																<div key={index} className="p-3 border rounded-lg space-y-2">
																	<div className="flex items-start justify-between gap-2">
																		<p className="font-medium text-sm">{gap.keyword}</p>
																		<div className="flex gap-2 flex-shrink-0">
																			<Badge variant={gap.searchVolume === 'High' ? 'default' : gap.searchVolume === 'Medium' ? 'secondary' : 'outline'} className="text-xs">
																				{gap.searchVolume} Volume
																			</Badge>
																			<Badge variant={gap.competition === 'Low' ? 'default' : gap.competition === 'Medium' ? 'secondary' : 'outline'} className="text-xs">
																				{gap.competition} Competition
																			</Badge>
																		</div>
																	</div>
																	<p className="text-xs text-muted-foreground">{gap.opportunity}</p>
																</div>
															))}
														</div>
													</CardContent>
												</Card>

												{/* Differentiation Strategies */}
												<Card>
													<CardHeader>
														<CardTitle className="text-base">How to Stand Out</CardTitle>
													</CardHeader>
													<CardContent>
														<ul className="space-y-2">
															{marketIntelligence.differentiationStrategies.map((strategy, index) => (
																<li key={index} className="flex items-start gap-2">
																	<div className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
																		{index + 1}
																	</div>
																	<p className="text-sm">{strategy}</p>
																</li>
															))}
														</ul>
													</CardContent>
												</Card>

												{/* Industry Benchmarks */}
												<Card>
													<CardHeader>
														<CardTitle className="text-base">Industry Benchmarks</CardTitle>
														<CardDescription>What top performers are doing</CardDescription>
													</CardHeader>
													<CardContent>
														<div className="space-y-3">
															{marketIntelligence.industryBenchmarks.map((benchmark, index) => (
																<div key={index} className="p-3 bg-muted rounded-lg space-y-1">
																	<p className="font-medium text-sm">{benchmark.metric}</p>
																	<p className="text-sm text-blue-600">{benchmark.recommendation}</p>
																	<p className="text-xs text-muted-foreground">{benchmark.why}</p>
																</div>
															))}
														</div>
													</CardContent>
												</Card>

												{/* Strategic Recommendations */}
												<Card>
													<CardHeader>
														<CardTitle className="text-base">Strategic Recommendations</CardTitle>
														<CardDescription>Prioritized action items</CardDescription>
													</CardHeader>
													<CardContent>
														<ul className="space-y-2">
															{marketIntelligence.strategicRecommendations.map((recommendation, index) => (
																<li key={index} className="flex items-start gap-2">
																	<div className="w-6 h-6 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
																		{index + 1}
																	</div>
																	<p className="text-sm">{recommendation}</p>
																</li>
															))}
														</ul>
													</CardContent>
												</Card>

												{/* Suggested Tags */}
												<Card>
													<CardHeader>
														<CardTitle className="text-base flex items-center justify-between">
															Optimized Tags Based on Keyword Gaps
															<Button
																variant="outline"
																size="sm"
																onClick={() => copyToClipboard(marketIntelligence.suggestedTags.join(", "), "Tags")}
															>
																<Copy className="w-4 h-4 mr-2" />
																Copy
															</Button>
														</CardTitle>
													</CardHeader>
													<CardContent>
														<div className="flex flex-wrap gap-2">
															{marketIntelligence.suggestedTags.map((tag, index) => (
																<Badge key={index} variant="outline">
																	{tag}
																</Badge>
															))}
														</div>
													</CardContent>
												</Card>

												{/* Market Analysis */}
												<Card>
													<CardHeader>
														<CardTitle className="text-base">Detailed Market Analysis</CardTitle>
													</CardHeader>
													<CardContent>
														<p className="text-sm whitespace-pre-wrap">{marketIntelligence.marketAnalysis}</p>
													</CardContent>
												</Card>
											</div>
										)}
									</FeatureLock>
								</div>
							)}

							{/* Listing Score Page */}
							{activePage === "score" && (
								<div className="space-y-6">
									<div>
										<h2 className="text-2xl sm:text-3xl font-bold mb-2">Listing Score & SEO Audit</h2>
										<p className="text-muted-foreground">Get a comprehensive SEO analysis of your listing. Receive detailed scores for your title, tags, and description with actionable improvement suggestions.</p>
									</div>

									<FeatureLock>
										<Card>
											<CardHeader>
												<CardTitle className="flex items-center gap-2">
													<BarChart3 className="w-5 h-5" />
													Listing Score & SEO Audit
													<PremiumBadge />
												</CardTitle>
												<CardDescription>Get detailed scores and improvement suggestions</CardDescription>
											</CardHeader>
											<CardContent className="space-y-4">
												<div className="space-y-2">
													<Label htmlFor="score-title">Product Title</Label>
													<Input
														id="score-title"
														placeholder="Your product title..."
														value={scoreTitle}
														onChange={(e) => setScoreTitle(e.target.value)}
													/>
												</div>

												<div className="space-y-2">
													<Label htmlFor="score-description">Product Description</Label>
													<Textarea
														id="score-description"
														placeholder="Your product description..."
														value={scoreDescription}
														onChange={(e) => setScoreDescription(e.target.value)}
														rows={4}
													/>
												</div>

												<div className="space-y-2">
													<Label htmlFor="score-tags">Tags (comma separated)</Label>
													<Input
														id="score-tags"
														placeholder="tag1, tag2, tag3..."
														value={scoreTags}
														onChange={(e) => setScoreTags(e.target.value)}
													/>
												</div>

												<Button
													onClick={handleListingScore}
													disabled={!scoreTitle.trim() || !scoreDescription.trim() || !scoreTags.trim() || scoreMutation.isPending}
													className="w-full"
												>
													{scoreMutation.isPending ? "Scoring..." : "Score Listing"}
												</Button>
											</CardContent>
										</Card>

										{scoreResult && (
											<div className="space-y-4">
												<h3 className="text-xl font-semibold">Your Current Listing Scores</h3>
												<Card>
													<CardHeader>
														<CardTitle>Current SEO Performance</CardTitle>
													</CardHeader>
													<CardContent className="space-y-4">
														<div className="space-y-2">
															<div className="flex items-center justify-between">
																<span className="text-sm font-medium">Title Quality</span>
																<span className="text-lg font-bold">{scoreResult.titleScore}/100</span>
															</div>
															<Progress value={scoreResult.titleScore} className="h-2" />
														</div>

														<Separator />

														<div className="space-y-2">
															<div className="flex items-center justify-between">
																<span className="text-sm font-medium">Tag Effectiveness</span>
																<span className="text-lg font-bold">{scoreResult.tagScore}/100</span>
															</div>
															<Progress value={scoreResult.tagScore} className="h-2" />
														</div>

														<Separator />

														<div className="space-y-2">
															<div className="flex items-center justify-between">
																<span className="text-sm font-medium">Description Optimization</span>
																<span className="text-lg font-bold">{scoreResult.descriptionScore}/100</span>
															</div>
															<Progress value={scoreResult.descriptionScore} className="h-2" />
														</div>

														<Separator />

														<div className="space-y-2">
															<div className="flex items-center justify-between">
																<span className="text-sm font-medium">Overall Score</span>
																<span className="text-2xl font-bold">{scoreResult.overallScore}/100</span>
															</div>
															<Progress value={scoreResult.overallScore} className="h-3" />
														</div>
													</CardContent>
												</Card>

												<h3 className="text-xl font-semibold pt-4">Optimized Listing (AI-Generated)</h3>

												<Card>
													<CardHeader>
														<CardTitle className="text-sm sm:text-base flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
															<div className="flex items-center gap-2">
																<span>Optimized Title</span>
																<Badge variant="default" className="bg-green-600">Score: {scoreResult.optimizedTitleScore}/100</Badge>
															</div>
															<Button
																variant="outline"
																size="sm"
																onClick={() => copyToClipboard(scoreResult.optimizedTitle, "Optimized Title")}
																className="min-h-[36px] w-full sm:w-auto"
															>
																<Copy className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
																Copy
															</Button>
														</CardTitle>
													</CardHeader>
													<CardContent>
														<p className="text-sm sm:text-base md:text-lg break-words">{scoreResult.optimizedTitle}</p>
														<p className="text-xs text-muted-foreground mt-2">{scoreResult.optimizedTitle.length}/140 characters</p>
													</CardContent>
												</Card>

												<Card>
													<CardHeader>
														<CardTitle className="text-sm sm:text-base flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
															<div className="flex items-center gap-2">
																<span>Optimized Description</span>
																<Badge variant="default" className="bg-green-600">Score: {scoreResult.optimizedDescriptionScore}/100</Badge>
															</div>
															<Button
																variant="outline"
																size="sm"
																onClick={() => copyToClipboard(scoreResult.optimizedDescription, "Optimized Description")}
																className="min-h-[36px] w-full sm:w-auto"
															>
																<Copy className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
																Copy
															</Button>
														</CardTitle>
													</CardHeader>
													<CardContent>
														<p className="whitespace-pre-wrap text-sm sm:text-base break-words">{scoreResult.optimizedDescription}</p>
													</CardContent>
												</Card>

												<Card>
													<CardHeader>
														<CardTitle className="text-sm sm:text-base flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
															<div className="flex items-center gap-2">
																<span>Optimized Tags ({scoreResult.optimizedTags.length}/13)</span>
																<Badge variant="default" className="bg-green-600">Score: {scoreResult.optimizedTagsScore}/100</Badge>
															</div>
															<Button
																variant="outline"
																size="sm"
																onClick={() => copyToClipboard(scoreResult.optimizedTags.join(", "), "Optimized Tags")}
																className="min-h-[36px] w-full sm:w-auto"
															>
																<Copy className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
																Copy
															</Button>
														</CardTitle>
													</CardHeader>
													<CardContent>
														<div className="flex flex-wrap gap-1.5 sm:gap-2">
															{scoreResult.optimizedTags.map((tag, index) => (
																<Badge key={index} variant="outline" className="text-xs sm:text-sm break-words">
																	{tag}
																</Badge>
															))}
														</div>
													</CardContent>
												</Card>

												<Card>
													<CardHeader>
														<CardTitle className="flex items-center justify-between">
															<span className="text-base">Overall Optimized Score</span>
															<span className="text-2xl font-bold text-green-600">
																{Math.round((scoreResult.optimizedTitleScore + scoreResult.optimizedTagsScore + scoreResult.optimizedDescriptionScore) / 3)}/100
															</span>
														</CardTitle>
													</CardHeader>
													<CardContent>
														<Progress
															value={(scoreResult.optimizedTitleScore + scoreResult.optimizedTagsScore + scoreResult.optimizedDescriptionScore) / 3}
															className="h-3"
														/>
													</CardContent>
												</Card>

												<Card>
													<CardHeader>
														<CardTitle className="text-base">Improvement Suggestions</CardTitle>
													</CardHeader>
													<CardContent>
														<ul className="space-y-3">
															{scoreResult.suggestions.map((suggestion, index) => (
																<li key={index} className="flex items-start gap-2">
																	<div className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
																		{index + 1}
																	</div>
																	<p className="text-sm">{suggestion}</p>
																</li>
															))}
														</ul>
													</CardContent>
												</Card>
											</div>
										)}
									</FeatureLock>
								</div>
							)}

							{/* Pricing Page */}
							{activePage === "pricing" && (
								<div className="space-y-6">
									<div>
										<h2 className="text-2xl sm:text-3xl font-bold mb-2">Pricing Plans</h2>
										<p className="text-muted-foreground">Choose the perfect plan for your Etsy business. Unlock premium features to maximize your shop's potential and boost sales.</p>
									</div>

									<div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
										{/* Free Tier */}
										<Card className="border-2">
											<CardHeader className="p-4 sm:p-6">
												<CardTitle className="text-base sm:text-lg">Free</CardTitle>
												<div className="text-2xl sm:text-3xl font-bold">$0</div>
												<CardDescription className="text-xs sm:text-sm">Perfect for getting started</CardDescription>
											</CardHeader>
											<CardContent className="space-y-4 p-4 sm:p-6">
												<ul className="space-y-2 text-xs sm:text-sm">
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span>Basic listing optimization</span>
													</li>
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span>1 optimized title (140 chars)</span>
													</li>
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span>1 optimized description</span>
													</li>
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span>5 SEO keywords</span>
													</li>
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span>13 Etsy tags</span>
													</li>
												</ul>
												<Button variant="outline" className="w-full min-h-[44px] text-sm sm:text-base" disabled={subscription?.tier === "free"}>
													{subscription?.tier === "free" ? "Current Plan" : "Free Plan"}
												</Button>
											</CardContent>
										</Card>

										{/* Monthly Tier */}
										<Card className="border-2 border-amber-500 relative">
											<CardHeader className="p-4 sm:p-6">
												<CardTitle className="flex items-center gap-2 text-base sm:text-lg">
													Premium <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500" />
												</CardTitle>
												<div className="text-2xl sm:text-3xl font-bold">
													$5<span className="text-base sm:text-lg font-normal text-muted-foreground">/month</span>
												</div>
												<CardDescription className="text-xs sm:text-sm">Full access to all features</CardDescription>
											</CardHeader>
											<CardContent className="space-y-4 p-4 sm:p-6">
												<ul className="space-y-2 text-xs sm:text-sm">
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span className="font-semibold">Everything in Free, plus:</span>
													</li>
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span>Batch optimization (up to 10 listings)</span>
													</li>
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span>Tone/Style presets</span>
													</li>
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span>Advanced SEO keywords (20-25)</span>
													</li>
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span>Market intelligence</span>
													</li>
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span>Listing score & audit</span>
													</li>
												</ul>
												<Button
													className="w-full min-h-[44px] text-sm sm:text-base bg-gradient-to-r from-amber-500 to-amber-600"
													disabled={subscription?.tier === "monthly"}
													onClick={() => handleSubscribe("https://www.paypal.com/webapps/billing/plans/subscribe?plan_id=P-4N866828GW341201TNET65MI")}
												>
													{subscription?.tier === "monthly" ? "Current Plan" : "Upgrade to Monthly"}
												</Button>
											</CardContent>
										</Card>

										{/* Yearly Tier */}
										<Card className="border-2 border-amber-600 relative">
											<Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-500 to-amber-600 text-xs sm:text-sm">
												Save $20/year
											</Badge>
											<CardHeader className="p-4 sm:p-6 pt-6 sm:pt-8">
												<CardTitle className="flex items-center gap-2 text-base sm:text-lg">
													Premium Yearly <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600" />
												</CardTitle>
												<div className="text-2xl sm:text-3xl font-bold">
													$40<span className="text-base sm:text-lg font-normal text-muted-foreground">/year</span>
												</div>
												<CardDescription className="text-xs sm:text-sm">Best value - 2 months free!</CardDescription>
											</CardHeader>
											<CardContent className="space-y-4 p-4 sm:p-6">
												<ul className="space-y-2 text-xs sm:text-sm">
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span className="font-semibold">Everything in Premium, plus:</span>
													</li>
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span className="font-semibold">Save $20 per year</span>
													</li>
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span>Priority support</span>
													</li>
													<li className="flex items-start gap-2">
														<span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>
														<span>Early access to new features</span>
													</li>
												</ul>
												<Button
													className="w-full min-h-[44px] text-sm sm:text-base bg-gradient-to-r from-amber-600 to-amber-700"
													disabled={subscription?.tier === "yearly"}
													onClick={() => handleSubscribe("https://www.paypal.com/webapps/billing/plans/subscribe?plan_id=P-90397662H0170730GNET664I")}
												>
													{subscription?.tier === "yearly" ? "Current Plan" : "Upgrade to Yearly"}
												</Button>
											</CardContent>
										</Card>
									</div>

									<Card>
										<CardHeader className="p-4 sm:p-6">
											<CardTitle className="text-center text-base sm:text-lg md:text-xl">Feature Comparison</CardTitle>
										</CardHeader>
										<CardContent className="p-4 sm:p-6">
											<div className="overflow-x-auto -mx-4 sm:mx-0">
												<div className="min-w-[280px] px-4 sm:px-0">
													<table className="w-full text-xs sm:text-sm">
														<thead>
															<tr className="border-b">
																<th className="text-left py-2 pr-2">Feature</th>
																<th className="text-center py-2 px-2 sm:px-3">Free</th>
																<th className="text-center py-2 px-2 sm:px-3">Premium</th>
															</tr>
														</thead>
														<tbody className="divide-y">
															<tr>
																<td className="py-2 pr-2">Basic listing optimization</td>
																<td className="text-center px-2 sm:px-3">✓</td>
																<td className="text-center px-2 sm:px-3">✓</td>
															</tr>
															<tr>
																<td className="py-2 pr-2">SEO keywords</td>
																<td className="text-center px-2 sm:px-3">5</td>
																<td className="text-center px-2 sm:px-3">20-25</td>
															</tr>
															<tr>
																<td className="py-2 pr-2">Etsy tags</td>
																<td className="text-center px-2 sm:px-3">13</td>
																<td className="text-center px-2 sm:px-3">13</td>
															</tr>
															<tr>
																<td className="py-2 pr-2">Batch optimization</td>
																<td className="text-center px-2 sm:px-3">-</td>
																<td className="text-center px-2 sm:px-3">✓</td>
															</tr>
															<tr>
																<td className="py-2 pr-2">Tone/Style presets</td>
																<td className="text-center px-2 sm:px-3">-</td>
																<td className="text-center px-2 sm:px-3">✓</td>
															</tr>
															<tr>
																<td className="py-2 pr-2">Market intelligence</td>
																<td className="text-center px-2 sm:px-3">-</td>
																<td className="text-center px-2 sm:px-3">✓</td>
															</tr>
															<tr>
																<td className="py-2 pr-2">Listing score & audit</td>
																<td className="text-center px-2 sm:px-3">-</td>
																<td className="text-center px-2 sm:px-3">✓</td>
															</tr>
														</tbody>
													</table>
												</div>
											</div>
										</CardContent>
									</Card>
								</div>
							)}
						</main>
					</div>
				</div>
			</div>
		</TooltipProvider>
	);
}
