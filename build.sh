set -e
for name in CLOUDBASE_ENV_ID CLOUDBASE_REGION CLOUDBASE_PUBLISHABLE_KEY; do
  if [ -z "${!name:-}" ] && [ -f .env.local ]; then
    export "$name=$(sed -n "s/^${name}=//p" .env.local | head -n 1 | tr -d '\r')"
  fi
done
CLOUDBASE_REGION="${CLOUDBASE_REGION:-ap-shanghai}"
if [ -z "$CLOUDBASE_ENV_ID" ] || [ -z "$CLOUDBASE_PUBLISHABLE_KEY" ]; then
  echo "Missing CloudBase public settings. Existing release left untouched." >&2
  exit 1
fi
node release.cjs
