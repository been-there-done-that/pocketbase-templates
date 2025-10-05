import PocketBase from 'pocketbase';

// Create a PocketBase client instance
// Use environment variable or fallback to default local URL
const pbUrl = import.meta.env.VITE_POCKETBASE_URL || 'http://127.0.0.1:8090';
export const pb = new PocketBase(pbUrl);

// Real-time debugging is handled automatically by PocketBase
// No manual configuration needed

// Types for better type safety
export interface AuthResult {
	success: boolean;
	data?: any;
	error?: any;
}

// Helper function to get the current user
export function getCurrentUser() {
	return pb.authStore.model;
}

// Helper function to check if user is authenticated
export function isAuthenticated(): boolean {
	return pb.authStore.isValid;
}

// Helper function to logout
export function logout(): void {
	pb.authStore.clear();
}

// Helper function to login
export async function login(email: string, password: string): Promise<AuthResult> {
	try {
		const authData = await pb.collection('users').authWithPassword(email, password);
		return { success: true, data: authData };
	} catch (error: any) {
		console.error('Login error:', error);
		return { success: false, error: error.message || 'Login failed' };
	}
}

// Helper function to register
export async function register(email: string, password: string, passwordConfirm: string): Promise<AuthResult> {
	try {
		const data = await pb.collection('users').create({
			email,
			password,
			passwordConfirm
		});
		return { success: true, data };
	} catch (error: any) {
		console.error('Registration error:', error);
		return { success: false, error: error.message || 'Registration failed' };
	}
}
