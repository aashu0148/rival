import { API_ROUTES, type AuthResponse, type AuthUser, type LoginInput, type SignupInput } from "@/lib/contract"
import { apiRequest } from "@/lib/api-client"

export function signupApi(input: SignupInput): Promise<AuthResponse> {
  return apiRequest<AuthResponse>({
    method: "POST",
    path: API_ROUTES.AUTH_SIGNUP,
    body: input,
  })
}

export function loginApi(input: LoginInput): Promise<AuthResponse> {
  return apiRequest<AuthResponse>({
    method: "POST",
    path: API_ROUTES.AUTH_LOGIN,
    body: input,
  })
}

export function fetchMeApi(token: string): Promise<{ user: AuthUser }> {
  return apiRequest<{ user: AuthUser }>({
    method: "GET",
    path: API_ROUTES.AUTH_ME,
    token,
  })
}
