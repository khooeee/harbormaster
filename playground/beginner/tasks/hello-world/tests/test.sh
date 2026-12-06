#!/bin/sh
set -eu

if printf '%s\n' 'Hello, world!' | cmp -s /app/hello.txt -; then
    printf '1\n' > /logs/verifier/reward.txt
else
    printf '0\n' > /logs/verifier/reward.txt
fi
