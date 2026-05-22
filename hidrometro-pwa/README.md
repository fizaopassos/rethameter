# 💧 Leitor de Hidrômetro — PWA

PWA para leitura automática de hidrômetros via foto, usando IA (Claude Vision).

---

## Pré-requisitos

- Node.js 18+ instalado no servidor Linux
- Chave de API da Anthropic → https://console.anthropic.com

---

## Instalação

```bash
# 1. Entre na pasta do projeto
cd hidrometro-pwa

# 2. Instale as dependências
npm install

# 3. Configure as variáveis de ambiente
cp .env.example .env
nano .env
# Preencha: ANTHROPIC_API_KEY=sk-ant-...
# Opcional: PORT=3000

# 4. Gere os ícones do PWA
node gerar-icones.js

# 5. Inicie o servidor
npm start
```

Acesse em: **http://localhost:3000**

---

## Rodando em produção (Linux)

### Com PM2 (recomendado)

```bash
npm install -g pm2
pm2 start server.js --name hidrometro
pm2 save
pm2 startup   # configura para reiniciar com o sistema
```

### Com systemd

Crie `/etc/systemd/system/hidrometro.service`:

```ini
[Unit]
Description=Leitor de Hidrômetro PWA
After=network.target

[Service]
Type=simple
WorkingDirectory=/caminho/para/hidrometro-pwa
ExecStart=/usr/bin/node server.js
Restart=on-failure
EnvironmentFile=/caminho/para/hidrometro-pwa/.env
User=www-data

[Install]
WantedBy=multi-user.target
```

```bash
systemctl enable hidrometro
systemctl start hidrometro
```

### Com Nginx (proxy reverso + HTTPS)

O PWA precisa de HTTPS para funcionar no celular (câmera e instalação).
Exemplo de configuração Nginx:

```nginx
server {
    listen 80;
    server_name seu-dominio.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    server_name seu-dominio.com;

    ssl_certificate     /etc/letsencrypt/live/seu-dominio.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/seu-dominio.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        client_max_body_size 15M;
    }
}
```

Obtenha certificado gratuito com Let's Encrypt:
```bash
apt install certbot python3-certbot-nginx
certbot --nginx -d seu-dominio.com
```

---

## Estrutura do projeto

```
hidrometro-pwa/
├── server.js          ← Servidor Node.js + proxy da API
├── package.json
├── .env.example       ← Copie para .env e preencha
├── gerar-icones.js    ← Gera ícones SVG para o PWA
└── public/
    ├── index.html     ← App principal
    ├── manifest.json  ← Manifesto PWA
    ├── sw.js          ← Service Worker (cache offline)
    ├── css/
    │   └── app.css
    ├── js/
    │   └── app.js
    └── icons/
        ├── icon-192.svg
        └── icon-512.svg
```

---

## Custo estimado (Anthropic API)

| Leituras/mês | Custo aproximado (USD) |
|---|---|
| Até ~500 | < US$ 0,50 |
| 5.000 | ~US$ 3–5 |
| 20.000 | ~US$ 15–20 |

Valores estimados com `claude-sonnet-4`. Consulte https://www.anthropic.com/pricing para valores atuais.

---

## Histórico de leituras

O histórico é mantido **em memória** enquanto o servidor estiver rodando.
Para persistência real entre reinicializações, integre um banco de dados leve como SQLite:

```bash
npm install better-sqlite3
```

E adapte as rotas `/api/historico` no `server.js`.

---

## Instalando o PWA no celular

1. Acesse o endereço HTTPS do app no Chrome (Android) ou Safari (iOS)
2. Android: toque no menu → "Adicionar à tela inicial"
3. iOS: toque em Compartilhar → "Adicionar à Tela de Início"
