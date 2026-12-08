// Serverless API endpoint for external site authentication (www.araujoimoveiscaratinga.com.br)
import { loadUsersFromCloud } from './users.js';

export default async function handler(req, res) {
  // CORS Headers allowing cross-origin requests from www.araujoimoveiscaratinga.com.br
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Método não permitido.' });
  }

  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Por favor, informe e-mail e senha.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    // Load authoritative cloud users list (shared with /api/users)
    const activeUsers = await loadUsersFromCloud({ bypassCache: true });

    // Match user by email/phone & password
    const matched = activeUsers.find(u => {
      if (!u) return false;
      if (u.status && String(u.status).toLowerCase() === 'inativo') return false;
      const uEmail = (u.email || '').trim().toLowerCase();
      const uPhone = (u.phone || u.telefone || '').replace(/\D/g, '');
      const cleanInput = cleanEmail.replace(/\D/g, '');

      const emailOrPhoneMatch = uEmail === cleanEmail || (cleanInput.length >= 8 && uPhone.endsWith(cleanInput));

      const uPass = (u.password || '').trim();
      const passMatch = uPass ? (uPass === cleanPassword) : (cleanPassword === '123456');

      return emailOrPhoneMatch && passMatch;
    });

    if (matched) {
      const rawRole = (matched.role || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const roleParam = rawRole.includes('admin')
        ? 'admin'
        : rawRole.includes('inquilino')
          ? 'inquilino'
          : rawRole.includes('proprietario')
            ? 'proprietario'
            : 'colaborador';
      const redirectUrl = `https://crmaraujoimoveis.vercel.app/?role=${encodeURIComponent(roleParam)}&portal=${encodeURIComponent(roleParam)}&email=${encodeURIComponent(matched.email || cleanEmail)}&password=${encodeURIComponent(matched.password || cleanPassword)}`;

      return res.status(200).json({
        success: true,
        user: {
          id: matched.id,
          name: matched.name,
          email: matched.email || cleanEmail,
          role: matched.role
        },
        portalUrl: redirectUrl,
        message: 'Acesso permitido. Autenticado no CRM Araújo Imóveis.'
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Conta não cadastrada ou senha incorreta no CRM Araújo Imóveis.'
    });
  } catch (err) {
    console.error("Auth API error:", err);
    return res.status(500).json({ success: false, message: 'Erro interno ao validar credenciais.' });
  }
}
