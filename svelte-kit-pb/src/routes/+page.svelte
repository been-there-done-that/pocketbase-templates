<script lang="ts">
	import { pb, getCurrentUser, isAuthenticated, login, register, logout } from '$lib/pocketbase';
	import { onMount } from 'svelte';

	// Reactive state using Svelte 5 runes
	let user = $state(getCurrentUser());
	let isLoggedIn = $state(isAuthenticated());
	let email = $state('');
	let password = $state('');
	let passwordConfirm = $state('');
	let isRegistering = $state(false);
	let message = $state('');
	let isLoading = $state(false);
	let collections = $state<any[]>([]);
	
	// Word generator state
	let generatedWords = $state<any[]>([]);
	let wordSubscription: any = null;
	let currentWord = $state('');
	let isGenerating = $state(false);
	let isLoadingWords = $state(true); // Start with loading state

	// Update auth state when PocketBase auth changes
	onMount(() => {
		const unsubscribe = pb.authStore.onChange(() => {
			user = getCurrentUser();
			isLoggedIn = isAuthenticated();
		});

		// Load collections if authenticated
		if (isLoggedIn) {
			loadCollections();
			startWordSubscription();
		} else {
			// If not logged in, don't show loading state
			isLoadingWords = false;
		}

		return () => {
			unsubscribe();
			stopWordSubscription();
		};
	});

	async function handleLogin() {
		if (!email || !password) {
			message = 'Please fill in all fields';
			return;
		}

		isLoading = true;
		message = '';

		const result = await login(email, password);
		
		if (result.success) {
			message = 'Login successful!';
			email = '';
			password = '';
			isLoadingWords = true; // Show loading when user logs in
			await loadCollections();
		} else {
			message = `Login failed: ${result.error}`;
		}
		
		isLoading = false;
	}

	async function handleRegister() {
		if (!email || !password || !passwordConfirm) {
			message = 'Please fill in all fields';
			return;
		}

		if (password !== passwordConfirm) {
			message = 'Passwords do not match';
			return;
		}

		isLoading = true;
		message = '';

		const result = await register(email, password, passwordConfirm);
		
		if (result.success) {
			message = 'Registration successful! Please login.';
			isRegistering = false;
			email = '';
			password = '';
			passwordConfirm = '';
		} else {
			message = `Registration failed: ${result.error}`;
		}
		
		isLoading = false;
	}

	async function handleLogout() {
		stopWordSubscription();
		logout();
		message = 'Logged out successfully';
		collections = [];
		generatedWords = [];
	}

	async function loadCollections() {
		try {
			const result = await pb.collections.getFullList();
			collections = result;
		} catch (error) {
			console.error('Failed to load collections:', error);
		}
	}


	// Word generator functions
	async function startWordSubscription() {
		if (!isLoggedIn || wordSubscription) return;

		try {
			// Subscribe to word_generator collection for real-time word updates
			wordSubscription = await pb.realtime.subscribe('word_generator', (e) => {
				console.log('Word event received:', e);
				if (e.action === 'create' && e.record) {
					const wordEvent = {
						id: e.record.id,
						word: e.record.word,
						user: e.record.user,
						timestamp: new Date().toLocaleTimeString(),
						created: e.record.created
					};
					generatedWords = [wordEvent, ...generatedWords.slice(0, 19)]; // Keep last 20 words
				}
			});

			// Load existing words
			await loadExistingWords();
		} catch (error) {
			console.warn('Word subscription failed (collection may not exist):', error);
			// Don't show error to user, just log it
			// Ensure loading state is stopped even if subscription fails
			isLoadingWords = false;
		}
	}

	function stopWordSubscription() {
		if (wordSubscription) {
			pb.realtime.unsubscribe(wordSubscription);
			wordSubscription = null;
		}
	}

	async function loadExistingWords() {
		isLoadingWords = true;
		try {
			const result = await pb.collection('word_generator').getList(1, 20, {
				sort: '-created'
			});
			generatedWords = result.items.map(item => ({
				id: item.id,
				word: item.word,
				user: item.user,
				timestamp: new Date(item.created).toLocaleTimeString(),
				created: item.created
			}));
		} catch (error) {
			console.warn('Could not load existing words (collection may not exist):', error);
			// Don't show error to user, just start with empty array
			generatedWords = [];
		} finally {
			isLoadingWords = false;
		}
	}

	async function generateRandomWord() {
		if (!isLoggedIn || isGenerating) return;

		isGenerating = true;
		
		const words = [
			'Adventure', 'Brilliant', 'Crystal', 'Dragon', 'Echo', 'Fantasy', 'Galaxy', 'Harmony',
			'Infinity', 'Journey', 'Knight', 'Legend', 'Mystic', 'Nebula', 'Ocean', 'Phoenix',
			'Quest', 'Rainbow', 'Star', 'Thunder', 'Universe', 'Vortex', 'Wonder', 'Xenon',
			'Yellow', 'Zenith', 'Amber', 'Blaze', 'Cosmic', 'Dream', 'Eternal', 'Flame',
			'Golden', 'Hero', 'Ice', 'Jade', 'Light', 'Magic', 'Noble', 'Opal', 'Prism'
		];

		const randomWord = words[Math.floor(Math.random() * words.length)];
		currentWord = randomWord;

		try {
			// Save to PocketBase - this will trigger real-time events
			const result = await pb.collection('word_generator').create({
				word: randomWord,
				user: user?.email || 'Anonymous'
			});
			console.log('Word saved to PocketBase:', result);
		} catch (error) {
			console.error('Failed to save word:', error);
		}

		isGenerating = false;
	}

</script>

<div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
			<!-- Header -->
			<div class="text-center mb-8 col-span-full">
				<h1 class="text-4xl font-bold text-gray-900 mb-4">
					PocketBase + SvelteKit 5 Demo
				</h1>
				<p class="text-lg text-gray-600">
					Showcasing PocketBase integration with Svelte 5 runes and Tailwind 4
				</p>
			</div>
	
	<div class="max-w-7xl mx-auto">
		<div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
			<!-- Main Content -->
			<div class="lg:col-span-2 space-y-8">

		<!-- Connection Status -->
		<div class="bg-white rounded-lg shadow-md p-6 mb-8">
			<h2 class="text-xl font-semibold text-gray-800 mb-4">Connection Status</h2>
			<div class="flex items-center gap-3">
				<div class="w-3 h-3 rounded-full {isLoggedIn ? 'bg-green-500' : 'bg-red-500'}"></div>
				<span class="text-gray-700">
					{isLoggedIn ? 'Connected to PocketBase' : 'Not connected to PocketBase'}
				</span>
			</div>
			{#if isLoggedIn && user}
				<div class="mt-3 p-3 bg-green-50 rounded-md">
					<p class="text-sm text-green-800">
						<strong>Logged in as:</strong> {user.email}
					</p>
					<p class="text-xs text-green-600">
						<strong>User ID:</strong> {user.id}
					</p>
				</div>
			{/if}
		</div>

		<!-- Authentication Section -->
		{#if !isLoggedIn}
			<div class="bg-white rounded-lg shadow-md p-6 mb-8">
				<h2 class="text-xl font-semibold text-gray-800 mb-4">
					{isRegistering ? 'Register' : 'Login'}
				</h2>
				
				<form onsubmit={(e) => { e.preventDefault(); isRegistering ? handleRegister() : handleLogin(); }} class="space-y-4">
					<div>
						<label for="email" class="block text-sm font-medium text-gray-700 mb-1">
							Email
						</label>
						<input
							type="email"
							id="email"
							bind:value={email}
							class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
							placeholder="Enter your email"
							required
						/>
					</div>
					
					<div>
						<label for="password" class="block text-sm font-medium text-gray-700 mb-1">
							Password
						</label>
						<input
							type="password"
							id="password"
							bind:value={password}
							class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
							placeholder="Enter your password"
							required
						/>
					</div>
					
					{#if isRegistering}
						<div>
							<label for="passwordConfirm" class="block text-sm font-medium text-gray-700 mb-1">
								Confirm Password
							</label>
							<input
								type="password"
								id="passwordConfirm"
								bind:value={passwordConfirm}
								class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
								placeholder="Confirm your password"
								required
							/>
						</div>
					{/if}
					
					<div class="flex gap-3">
						<button
							type="submit"
							disabled={isLoading}
							class="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
						>
							{isLoading ? 'Loading...' : (isRegistering ? 'Register' : 'Login')}
						</button>
						
						<button
							type="button"
							onclick={() => { isRegistering = !isRegistering; message = ''; }}
							class="px-4 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
						>
							{isRegistering ? 'Switch to Login' : 'Switch to Register'}
						</button>
					</div>
				</form>
			</div>
		{/if}

		<!-- User Section (when logged in) -->
		{#if isLoggedIn}
			<div class="bg-white rounded-lg shadow-md p-6 mb-8">
				<h2 class="text-xl font-semibold text-gray-800 mb-4">User Dashboard</h2>
				
				<!-- User Info -->
				<div class="bg-green-50 rounded-lg p-4 mb-6">
					<div class="flex items-center gap-3 mb-3">
						<div class="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white font-bold">
							{user?.email?.charAt(0).toUpperCase()}
						</div>
						<div>
							<h3 class="font-medium text-gray-900">{user?.email}</h3>
							<p class="text-sm text-gray-600">User ID: {user?.id}</p>
						</div>
					</div>
					<div class="flex items-center gap-2">
						<div class="w-2 h-2 bg-green-500 rounded-full"></div>
						<span class="text-sm text-green-700">Connected to PocketBase</span>
					</div>
				</div>

				<!-- Actions -->
				<div class="flex gap-3">
					<button
						onclick={handleLogout}
						class="bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
					>
						Logout
					</button>
				</div>
			</div>
		{/if}

		<!-- Message Display -->
		{#if message}
			<div class="bg-white rounded-lg shadow-md p-4 mb-8">
				<div class="flex items-center gap-2">
					<div class="w-2 h-2 rounded-full bg-blue-500"></div>
					<p class="text-gray-700">{message}</p>
				</div>
			</div>
		{/if}

		<!-- Collections Display -->
		{#if isLoggedIn && collections.length > 0}
			<div class="bg-white rounded-lg shadow-md p-6 mb-8">
				<h2 class="text-xl font-semibold text-gray-800 mb-4">Available Collections</h2>
				<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
					{#each collections as collection}
						<div class="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
							<h3 class="font-medium text-gray-900 mb-2">{collection.name}</h3>
							<p class="text-sm text-gray-600 mb-2">{collection.type}</p>
							{#if collection.schema}
								<div class="text-xs text-gray-500">
									<strong>Fields:</strong> {Object.keys(collection.schema).length}
								</div>
							{/if}
						</div>
					{/each}
				</div>
			</div>
		{/if}
			</div>

		<!-- Right Sidebar - Real-time Events & Word Generator -->
		<div class="lg:col-span-1">
			{#if isLoggedIn}
				<div class="space-y-6 sticky top-8">
					<!-- Word Generator Section -->
					<div class="bg-white rounded-lg shadow-md p-6 flex flex-col h-full">
						<h2 class="text-xl font-semibold text-gray-800 mb-4">Word Generator</h2>
						<p class="text-sm text-gray-600 mb-4">Generate words that appear in real-time for all users!</p>
						
						<button
							onclick={generateRandomWord}
							disabled={isGenerating}
							class="w-full bg-purple-600 text-white py-3 px-4 rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed font-medium mb-4"
						>
							{isGenerating ? 'Generating...' : '🎲 Generate Word'}
						</button>
						
						{#if currentWord}
							<div class="bg-purple-100 text-purple-800 px-4 py-3 rounded-md font-medium text-center">
								Current: {currentWord}
							</div>
						{/if}

						<!-- Recent Words -->
						<div class="mt-6 flex-1 flex flex-col">
							<h3 class="font-semibold text-gray-800 mb-4 text-base border-b border-gray-200 pb-2">Recent Words</h3>
							<div class="flex-1 bg-gray-50 rounded-lg p-4 border border-gray-200">
								{#if isLoadingWords}
									<div class="flex items-center justify-center h-[45vh] text-center">
										<div class="text-gray-500">
											<div class="animate-spin w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full mx-auto mb-4"></div>
											<p class="text-sm">Loading words...</p>
										</div>
									</div>
								{:else if generatedWords.length > 0}
									<div class="space-y-3 h-[45vh] overflow-y-auto pr-2">
										{#each generatedWords.slice(0, 10) as word}
											<div class="flex items-center justify-between bg-white p-3 rounded-md border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
												<div class="flex items-center gap-3">
													<div class="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
														<span class="text-purple-600 font-bold text-sm">🎲</span>
													</div>
													<div>
														<span class="font-semibold text-gray-900 text-sm">{word.word}</span>
														<div class="text-xs text-gray-500">by {word.user}</div>
													</div>
												</div>
												<span class="text-xs text-gray-400 font-medium">{word.timestamp}</span>
											</div>
										{/each}
									</div>
								{:else}
									<div class="flex items-center justify-center h-[45vh] text-center">
										<div class="text-gray-500">
											<div class="text-4xl mb-2">🎲</div>
											<p class="text-sm">No words generated yet</p>
											<p class="text-xs text-gray-400 mt-1">Click the button above to generate your first word!</p>
										</div>
									</div>
								{/if}
							</div>
						</div>
					</div>
				</div>
			{/if}

	</div>
</div>
</div>
</div>
