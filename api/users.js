// Serverless endpoint to manage system users globally across all devices
const BUCKET_ID = process.env.KV_BUCKET_ID || "araujo_imoveis_crm_users_v2";

const defaultUsers = [
  {
    id: "u_1787097965702",
    name: "Marcelo",
    email: "marcaiasolucoes@gmail.com",
    role: "Administrador",
    status: "Ativo",
    password: "123456"
  },
  {
    id: "u_miguel_colaborador",
    name: "Miguel",
    email: "miguelmr.pessoal@gmail.com",
    role: "Administrador",
    status: "Ativo",
    password: "123456"
  }
];

const SEED_CONTRACT_PORTAL_USERS = [
  {
    id: "usr_prop_patricia_reis",
    name: "Patricia Ribeiro Alves Reis",
    email: "patricia.reis@araujoimoveis.com.br",
    phone: "(33) 99914-1089",
    cpf: "819.899.891-87",
    rg: "1.698.745 / SSP-DF",
    address: "Rua Professor Olinto, nº 331, Casa, Caratinga-MG",
    role: "Proprietário",
    status: "Ativo",
    password: "819899",
    color: "#3b82f6"
  },
  {
    id: "usr_inq_felipe_ferreira",
    name: "Felipe José Ferreira",
    email: "felipe.ferreira@araujoimoveis.com.br",
    phone: "(33) 99828-1437",
    cpf: "020.845.106-43",
    rg: "MG-20.183.288 / SSP-MG",
    address: "Rua Professor Olinto, nº 331, Apartamento 01, Nossa Senhora Aparecida, Caratinga-MG",
    role: "Inquilino",
    status: "Ativo",
    password: "020845",
    color: "#10b981"
  },
  {
    id: "usr_prop_genadir_silva",
    name: "Genadir Florentino da Silva",
    email: "genadir.silva@araujoimoveis.com.br",
    phone: "",
    cpf: "058.493.436-01",
    rg: "MG-13268271 SSP",
    address: "Cabeceira do Jacutinga, s/n, Distrito de Santa Luzia, Caratinga-MG",
    role: "Proprietário",
    status: "Ativo",
    password: "058493",
    color: "#3b82f6"
  },
  {
    id: "usr_inq_elisabeth_batalha",
    name: "Elisabeth Carlos Batalha",
    email: "elisabeth.batalha@araujoimoveis.com.br",
    phone: "",
    cpf: "565.385.966-49",
    rg: "MG3690547 SSP",
    address: "Rua Raimunda Lopes da Cunha, nº 125, Bairro Limoeiro, Caratinga-MG",
    spouse: "Silvio das Dores Gonçalves de Sousa (CPF 041.830.916-75)",
    role: "Inquilino",
    status: "Ativo",
    password: "565385",
    color: "#10b981"
  }
];

function encodeBase64Url(str) {
  return Buffer.from(str, 'utf-8').toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

function decodeBase64Url(safeStr) {
  if (!safeStr) return '';
  const clean = safeStr.replace(/"/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = clean + '='.repeat((4 - clean.length % 4) % 4);
  return Buffer.from(padded, 'base64').toString('utf-8');
}

export default async function handler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      const listRes = await fetch(`https://keyvalue.immanuel.co/api/KeyVal/GetValue/${BUCKET_ID}/users_list`);
      if (!listRes.ok) {
        return res.status(200).json(defaultUsers);
      }

      const rawListText = await listRes.text();
      if (!rawListText || rawListText === '""' || rawListText === '"null"' || rawListText === 'null') {
        // Initialize cloud database with defaults + contract portal clients
        const initialAll = [...defaultUsers, ...SEED_CONTRACT_PORTAL_USERS];
        const ids = initialAll.map(u => u.id);
        const encodedList = encodeBase64Url(JSON.stringify(ids));
        await fetch(`https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/users_list/${encodedList}`, { method: 'POST' });
        await fetch(`https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/seed_contracts_2026_v1/true`, { method: 'POST' });
        
        // Write each user to the KV store in parallel
        await Promise.all(initialAll.map(async (user) => {
          const encodedUser = encodeBase64Url(JSON.stringify(user));
          await fetch(`https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/user_${user.id}/${encodedUser}`, { method: 'POST' });
        }));

        return res.status(200).json(initialAll);
      }

      try {
        const decodedListStr = decodeBase64Url(rawListText);
        const userIds = JSON.parse(decodedListStr);
        
        if (Array.isArray(userIds) && userIds.length > 0) {
          // Fetch all users in parallel
          const users = await Promise.all(userIds.map(async (id) => {
            try {
              const uRes = await fetch(`https://keyvalue.immanuel.co/api/KeyVal/GetValue/${BUCKET_ID}/user_${id}`);
              if (uRes.ok) {
                const rawUserText = await uRes.text();
                if (rawUserText && rawUserText !== '""' && rawUserText !== '"null"' && rawUserText !== 'null') {
                  const decodedUserStr = decodeBase64Url(rawUserText);
                  return JSON.parse(decodedUserStr);
                }
              }
            } catch (err) {
              console.error(`Error loading user ${id}:`, err);
            }
            return null;
          }));

          const activeUsers = users.filter(u => u !== null);
          // Ensure default essential master users (Marcelo and Miguel) are present and have Administrador role
          let listModified = false;
          defaultUsers.forEach(defUser => {
            const idx = activeUsers.findIndex(u => (u.email || '').trim().toLowerCase() === defUser.email.toLowerCase());
            if (idx === -1) {
              activeUsers.push(defUser);
              listModified = true;
            } else {
              // Garante que Marcelo e Miguel sejam Administradores permanentes
              if (activeUsers[idx].role !== 'Administrador' || activeUsers[idx].status !== 'Ativo') {
                activeUsers[idx].role = 'Administrador';
                activeUsers[idx].status = 'Ativo';
                listModified = true;
              }
            }
          });

          // Garante semeadura única dos clientes dos 2 contratos de locação caso ainda não tenham sido aplicados na nuvem
          try {
            const seedCheckRes = await fetch(`https://keyvalue.immanuel.co/api/KeyVal/GetValue/${BUCKET_ID}/seed_contracts_2026_v1`);
            const seedCheckText = seedCheckRes.ok ? await seedCheckRes.text() : '';
            const alreadySeeded = seedCheckText && seedCheckText.includes('true');
            if (!alreadySeeded) {
              SEED_CONTRACT_PORTAL_USERS.forEach(seedUser => {
                const exists = activeUsers.some(u => (u.email || '').trim().toLowerCase() === seedUser.email.toLowerCase());
                if (!exists) {
                  activeUsers.push(seedUser);
                  listModified = true;
                }
              });
              await fetch(`https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/seed_contracts_2026_v1/true`, { method: 'POST' });
            }
          } catch (seedErr) {
            console.warn("Seed check warning:", seedErr.message);
          }

          if (listModified) {
            try {
              const ids = activeUsers.map(u => u && u.id).filter(Boolean);
              const encodedList = encodeBase64Url(JSON.stringify(ids));
              await fetch(`https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/users_list/${encodedList}`, { method: 'POST' });
              await Promise.all(activeUsers.map(async (u) => {
                const encoded = encodeBase64Url(JSON.stringify(u));
                await fetch(`https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/user_${u.id}/${encoded}`, { method: 'POST' });
              }));
            } catch (syncErr) {
              console.error("Error auto-syncing missing default users:", syncErr);
            }
          }

          if (activeUsers.length > 0) {
            return res.status(200).json(activeUsers);
          }
        }
      } catch (parseErr) {
        console.error("Error parsing users_list:", rawListText, parseErr);
      }

      return res.status(200).json(defaultUsers);
    }

    if (req.method === 'POST') {
      const rawUsers = Array.isArray(req.body) ? req.body : (req.body?.users && Array.isArray(req.body.users) ? req.body.users : null);
      if (!rawUsers) {
        return res.status(400).json({ error: 'Body must be an array of users' });
      }

      // Garante imunidade e permanência de Marcelo e Miguel como Administradores
      const users = [...rawUsers];
      defaultUsers.forEach(defUser => {
        const idx = users.findIndex(u => (u.email || '').trim().toLowerCase() === defUser.email.toLowerCase());
        if (idx === -1) {
          users.push(defUser);
        } else {
          users[idx] = { ...users[idx], role: 'Administrador', status: 'Ativo' };
        }
      });

      const ids = users.map(u => u && u.id).filter(Boolean);
      const encodedList = encodeBase64Url(JSON.stringify(ids));
      
      // Update the user list index
      const listRes = await fetch(`https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/users_list/${encodedList}`, { method: 'POST' });
      if (!listRes.ok) {
        throw new Error("Failed to save users_list index");
      }

      // Save each user in parallel
      await Promise.all(users.map(async (user) => {
        if (!user || !user.id) return;
        const encodedUser = encodeBase64Url(JSON.stringify(user));
        const uRes = await fetch(`https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/user_${user.id}/${encodedUser}`, { method: 'POST' });
        if (!uRes.ok) {
          console.error(`Failed to save user ${user.id} to KV store`);
        }
      }));

      return res.status(200).json({ success: true, count: users.length, users });
    }

    if (req.method === 'DELETE') {
      const targetId = (req.query?.id || req.body?.id || '').toString().toLowerCase().trim();
      const targetEmail = (req.query?.email || req.body?.email || '').toString().toLowerCase().trim();
      if (!targetId && !targetEmail) return res.status(400).json({ error: 'Missing user id or email' });

      // Bloqueio de exclusão para administradores mestres
      if (
        targetId.includes('marcelo') ||
        targetId.includes('miguel') ||
        targetId === 'u_1787097965702' ||
        targetId === 'u_miguel_colaborador' ||
        targetEmail.includes('marcaiasolucoes') ||
        targetEmail.includes('marcalasolucoes') ||
        targetEmail.includes('miguelmr.pessoal') ||
        targetEmail.includes('miguelplaysn')
      ) {
        return res.status(403).json({ error: 'Usuários mestres (Marcelo e Miguel) possuem imunidade e não podem ser excluídos.' });
      }

      const listRes = await fetch(`https://keyvalue.immanuel.co/api/KeyVal/GetValue/${BUCKET_ID}/users_list`);
      if (listRes.ok) {
        const rawListText = await listRes.text();
        if (rawListText && rawListText !== '""' && rawListText !== '"null"') {
          try {
            const userIds = JSON.parse(decodeBase64Url(rawListText));
            const updatedIds = (userIds || []).filter(id => id !== targetId);
            const encodedList = encodeBase64Url(JSON.stringify(updatedIds));
            await fetch(`https://keyvalue.immanuel.co/api/KeyVal/UpdateValue/${BUCKET_ID}/users_list/${encodedList}`, { method: 'POST' });
          } catch (e) {}
        }
      }
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error("API error:", err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
