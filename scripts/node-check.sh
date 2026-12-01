#!/usr/bin/env bash
# Run on RISPL's server to decide hosting (TD5): can it run this stack?
ok=1
check() { if eval "$2" >/dev/null 2>&1; then echo "PASS  $1"; else echo "FAIL  $1"; ok=0; fi; }
check "Node 22 or newer" 'node -e "process.exit(+process.versions.node.split(\".\")[0]>=22?0:1)"'
check "npm available" 'npm -v'
check "Docker available (preferred)" 'docker --version'
check "PostgreSQL 16 client or server" 'psql --version'
check "Port 3000 free" '! (ss -ltn | grep -q ":3000 ")'
check "At least 2 GB RAM" '[ "$(awk "/MemTotal/ {print int(\$2/1024)}" /proc/meminfo)" -ge 2000 ]'
check "At least 10 GB free disk" '[ "$(df -Pm . | awk "NR==2{print \$4}")" -ge 10000 ]'
check "Outbound HTTPS to registry.npmjs.org" 'curl -sSfI https://registry.npmjs.org'
[ $ok -eq 1 ] && echo "RESULT: server passes the Node check" || echo "RESULT: server FAILS; use Oracle Cloud Always Free (fallback)"
