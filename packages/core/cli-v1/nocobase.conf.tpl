log_format apm '"$time_local" client=$remote_addr '
               'method=$request_method request="$request" '
               'request_length=$request_length '
               'status=$status bytes_sent=$bytes_sent '
               'body_bytes_sent=$body_bytes_sent '
               'referer=$http_referer '
               'user_agent="$http_user_agent" '
               'upstream_addr=$upstream_addr '
               'upstream_status=$upstream_status '
               'request_time=$request_time '
               'upstream_response_time=$upstream_response_time '
               'upstream_connect_time=$upstream_connect_time '
               'upstream_header_time=$upstream_header_time';

map $http_x_forwarded_proto $upstream_x_forwarded_proto {
    default $http_x_forwarded_proto;
    ""      $scheme;
}

map $http_host $final_host {
    default $http_host;
    ""      $host;
}

# Preserve the gateway's cache policy for plugin metadata. Keep the existing lifetime for static bundles.
map $upstream_http_cache_control $plugin_file_expires {
    default off;
    ""      365d;
}

map $request_uri $legacy_file_app {
    default "";
    ~[?&]__appName=(?<legacy_file_app_name>[A-Za-z0-9_-]+)(?:&|$) $legacy_file_app_name;
}

server {
    listen 80;
    server_name _;

    root {{cwd}}/node_modules/@nocobase/app/dist/client;
    index index.html;
    client_max_body_size 0;
    access_log /var/log/nginx/nocobase.log apm;

    include /etc/nginx/mime.types;
    types { application/javascript mjs; }

    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    location = /_nocobase_legacy_file_auth {
        internal;
        proxy_pass http://127.0.0.1:{{apiPort}}{{publicPath}}api/auth:checkLegacyFileAccess;
        proxy_pass_request_body off;
        proxy_set_header Content-Length "";
        proxy_set_header Cookie $http_cookie;
        proxy_set_header Authorization $http_authorization;
        proxy_set_header X-App $legacy_file_app;
        proxy_set_header X-Original-URI $request_uri;
        proxy_set_header Host $final_host;
        proxy_set_header X-Forwarded-Proto $upstream_x_forwarded_proto;
    }

    location ~* ^{{publicPath}}storage/uploads/(.*\.(?:htm|html|pdf|svg|svgz|xht|xhtml|xml|xsl|xslt))$ {
        alias {{cwd}}/storage/uploads/$1;
        auth_request /_nocobase_legacy_file_auth;
        auth_request_set $legacy_auth_set_cookie $upstream_http_set_cookie;
        add_header Cache-Control "private, no-store" always;
        add_header Set-Cookie $legacy_auth_set_cookie always;
        add_header Content-Disposition "attachment" always;
        add_header Content-Security-Policy "sandbox" always;
        add_header X-Content-Type-Options "nosniff" always;
        access_log off;
        autoindex off;
    }

    location {{publicPath}}storage/uploads/ {
        alias {{cwd}}/storage/uploads/;
        auth_request /_nocobase_legacy_file_auth;
        auth_request_set $legacy_auth_set_cookie $upstream_http_set_cookie;
        add_header Cache-Control "private, no-store" always;
        add_header Set-Cookie $legacy_auth_set_cookie always;
        add_header Content-Security-Policy "sandbox" always;
        add_header X-Content-Type-Options "nosniff" always;
        access_log off;
        autoindex off;

        location ~* \.md$ {
            default_type text/markdown;
            add_header Content-Disposition "inline";
            add_header Cache-Control "private, no-store" always;
            add_header Set-Cookie $legacy_auth_set_cookie always;
            add_header Content-Security-Policy "sandbox" always;
            add_header X-Content-Type-Options "nosniff" always;
        }
    }

    location ^~ {{distPath}} {
        alias {{cwd}}/storage/dist-client/;
        expires 365d;
        add_header Cache-Control "public";
        access_log off;
        autoindex off;
    }

    location ^~ {{publicPath}}static/plugins/ {
        try_files "" @nocobase_plugin_file;
        # Nginx can serve regular bundles directly. Linked packages and assets need the gateway's real-path checks.
        location ~ ^{{pluginAssetsPrefix}}(?<plugin_asset>(?:@[A-Za-z0-9_-]+/)?[A-Za-z0-9_-]+/dist/client(?:-v2)?/(?:[A-Za-z0-9_-][A-Za-z0-9._-]*/)*[A-Za-z0-9_-][A-Za-z0-9._-]*)$ {
            alias {{cwd}}/node_modules/$plugin_asset;
            disable_symlinks on from={{cwd}}/node_modules;
            error_page 403 404 = @nocobase_plugin_file;
            if ($request_uri ~* "^[^?]*(?:%5c|\\x5c|/(?:[.]|%2e)(?:[.]|%2e)?/)") { return 400; }
            if (!-f $request_filename) { return 404; }
            expires 365d;
            access_log off;
        }
    }

    location @nocobase_plugin_file {
        proxy_pass http://127.0.0.1:{{apiPort}};
        proxy_set_header Host $final_host;
        proxy_set_header X-Forwarded-Proto $upstream_x_forwarded_proto;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        expires $plugin_file_expires;
        access_log off;
    }

    location = {{v2PublicPathNoTrailingSlash}} {
        return 302 {{v2PublicPath}}$is_args$args;
    }

    location {{v2PublicPath}}assets/ {
        alias {{cwd}}/node_modules/@nocobase/app/dist/client/v/assets/;
        expires 365d;
        add_header Cache-Control "public";
        access_log off;
        autoindex off;
    }

    location {{v2PublicPath}} {
        proxy_pass http://127.0.0.1:{{apiPort}};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $upstream_x_forwarded_proto;
        proxy_set_header Host $final_host;
        proxy_set_header Referer $http_referer;
        proxy_set_header User-Agent $http_user_agent;
        add_header Cache-Control 'no-cache, no-store';
        proxy_cache_bypass $http_upgrade;
        proxy_connect_timeout 600;
        proxy_send_timeout 600;
        proxy_read_timeout 600;
        send_timeout 600;
    }

    location ^~ {{settingsAssetsPath}} {
        alias {{cwd}}/node_modules/@nocobase/app/dist/client/settings/assets/;
        expires 365d;
        add_header Cache-Control "public";
        access_log off;
        autoindex off;
    }

    # The standalone Settings SPA is a Client V2 surface. Keep this matcher
    # narrow so legacy /admin/settings routes continue to use the v1 HTML.
    location ~ {{settingsDocumentPattern}} {
        proxy_pass http://127.0.0.1:{{apiPort}};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $upstream_x_forwarded_proto;
        proxy_set_header Host $final_host;
        proxy_set_header Referer $http_referer;
        proxy_set_header User-Agent $http_user_agent;
        add_header Cache-Control 'no-cache, no-store';
        proxy_cache_bypass $http_upgrade;
        proxy_connect_timeout 600;
        proxy_send_timeout 600;
        proxy_read_timeout 600;
        send_timeout 600;
    }

    # RFC 8414 root-mounted discovery compatibility for path-based issuers/resources.
    location ~ ^/\.well-known/oauth-authorization-server/(.+)$ {
        rewrite ^/\.well-known/oauth-authorization-server/(.+)$ /$1/.well-known/oauth-authorization-server break;
        proxy_pass http://127.0.0.1:{{apiPort}};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $upstream_x_forwarded_proto;
        proxy_set_header Host $final_host;
        proxy_set_header Referer $http_referer;
        proxy_set_header User-Agent $http_user_agent;
        add_header Cache-Control 'no-cache, no-store';
        proxy_cache_bypass $http_upgrade;
        proxy_connect_timeout 600;
        proxy_send_timeout 600;
        proxy_read_timeout 600;
        send_timeout 600;
    }

    location ~ ^/\.well-known/openid-configuration/(.+)$ {
        rewrite ^/\.well-known/openid-configuration/(.+)$ /$1/.well-known/openid-configuration break;
        proxy_pass http://127.0.0.1:{{apiPort}};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $upstream_x_forwarded_proto;
        proxy_set_header Host $final_host;
        proxy_set_header Referer $http_referer;
        proxy_set_header User-Agent $http_user_agent;
        add_header Cache-Control 'no-cache, no-store';
        proxy_cache_bypass $http_upgrade;
        proxy_connect_timeout 600;
        proxy_send_timeout 600;
        proxy_read_timeout 600;
        send_timeout 600;
    }

    # File access URLs are application routes. Keep them above the SPA
    # locations so Nginx forwards them to the NocoBase gateway.
    location ^~ {{publicPath}}files/ {
        proxy_pass http://127.0.0.1:{{apiPort}};
        proxy_http_version 1.1;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $upstream_x_forwarded_proto;
        proxy_set_header Host $final_host;
        proxy_set_header Referer $http_referer;
        proxy_set_header User-Agent $http_user_agent;
        add_header Cache-Control 'no-cache, no-store';
        proxy_connect_timeout 600;
        proxy_send_timeout 600;
        proxy_read_timeout 600;
        send_timeout 600;
    }



    location = {{publicPath}}{{portalClientPrefix}} {
        absolute_redirect off;
        return 302 {{v2PublicPath}}$is_args$args;
    }

    location = {{publicPath}}{{portalClientPrefix}}/ {
        absolute_redirect off;
        return 302 {{v2PublicPath}}$is_args$args;
    }

    location ^~ {{publicPath}}{{portalClientPrefix}}/apps/ {
        absolute_redirect off;

        if ($uri ~ ^{{publicPath}}{{portalClientPrefix}}/apps/(?<subapp>[A-Za-z0-9_-]+)/?$) {
            return 302 {{v2PublicPath}}apps/$subapp/$is_args$args;
        }

        if ($uri ~ ^{{publicPath}}{{portalClientPrefix}}/apps/(?<subapp>[A-Za-z0-9_-]+)/(?<portal>[A-Za-z0-9_-]+)$) {
            return 308 {{publicPath}}{{portalClientPrefix}}/apps/$subapp/$portal/$is_args$args;
        }

        if ($uri !~ ^{{publicPath}}{{portalClientPrefix}}/apps/(?<subapp>[A-Za-z0-9_-]+)/(?<portal>[A-Za-z0-9_-]+)/(?<portal_path>.*)$) {
            return 404;
        }

        root {{cwd}}/storage;

        if ($portal_path = "") {
            rewrite ^ /portals/$subapp/$portal/dist/index.html break;
        }

        try_files
            /portals/$subapp/$portal/dist/$portal_path
            /portals/$subapp/$portal/dist/$portal_path/
            /portals/$subapp/$portal/dist/index.html
            =404;
    }

    location ^~ {{publicPath}}{{portalClientPrefix}}/ {
        absolute_redirect off;

        if ($uri ~ ^{{publicPath}}{{portalClientPrefix}}/(?<portal>[A-Za-z0-9_-]+)$) {
            return 308 {{publicPath}}{{portalClientPrefix}}/$portal/$is_args$args;
        }

        if ($uri !~ ^{{publicPath}}{{portalClientPrefix}}/(?<portal>[A-Za-z0-9_-]+)/(?<portal_path>.*)$) {
            return 404;
        }

        root {{cwd}}/storage;

        if ($portal_path = "") {
            rewrite ^ /portals/main/$portal/dist/index.html break;
        }

        try_files
            /portals/main/$portal/dist/$portal_path
            /portals/main/$portal/dist/$portal_path/
            /portals/main/$portal/dist/index.html
            =404;
    }

    location {{publicPath}} {
        alias {{cwd}}/node_modules/@nocobase/app/dist/client/;
        try_files $uri $uri/ /index.html;
        add_header Last-Modified $date_gmt;
        add_header Cache-Control 'no-store, no-cache';
        add_header X-Robots-Tag "noindex, nofollow";
        if_modified_since off;
        expires off;
        etag off;
        location ~* \.(js|css)$ {
            expires 365d;
            add_header Cache-Control "public";
        }
    }

    {{otherLocation}}

    location ^~ {{publicPath}}api/ {
        proxy_pass http://127.0.0.1:{{apiPort}};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $upstream_x_forwarded_proto;
        proxy_set_header Host $final_host;
        proxy_set_header Referer $http_referer;
        proxy_set_header User-Agent $http_user_agent;
        add_header Cache-Control 'no-cache, no-store';
        proxy_cache_bypass $http_upgrade;
        proxy_connect_timeout 600;
        proxy_send_timeout 600;
        proxy_read_timeout 600;
        send_timeout 600;
    }

    location {{publicPath}}ws {
      proxy_pass http://127.0.0.1:{{apiPort}}{{publicPath}}ws;
      proxy_http_version 1.1;
      proxy_set_header Upgrade $http_upgrade;
      proxy_set_header Connection "Upgrade";
      proxy_set_header Host $final_host;
    }
}
