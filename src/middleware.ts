/**
 * middleware.ts — raiz do projeto (src/)
 * Protege todas as rotas autenticadas.
 * O middleware do @supabase/ssr SEMPRE precisa chamar supabase.auth.getUser()
 * para renovar tokens expirados (não getSession — ela não valida o JWT no servidor).
 */
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Rotas que exigem autenticação
const PROTECTED_ROUTES = ['/', '/add', '/history', '/reports', '/settings'];
// Rotas que só são acessíveis sem sessão
const AUTH_ROUTES = ['/login'];

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // 1. Propaga cookies no request para o restante do pipeline
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          // 2. Recria a response com os cookies atualizados
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANTE: sempre chamar getUser() — não getSession().
  // getUser() valida o JWT no servidor e renova tokens silenciosamente.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Usuário NÃO autenticado tentando acessar rota protegida → /login
  const isProtected = PROTECTED_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(route + '/')
  );
  if (!user && isProtected) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    return NextResponse.redirect(loginUrl);
  }

  // Usuário JÁ autenticado tentando acessar /login → /
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname === route);
  if (user && isAuthRoute) {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = '/';
    return NextResponse.redirect(homeUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Aplica o middleware em todas as rotas EXCETO:
     * - Arquivos estáticos (_next/static, _next/image, favicon, etc.)
     * - Arquivos de imagem públicos
     */
    '/((?!_next/static|_next/image|favicon.ico|icon-192.png|icon-512.png|manifest.json|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
