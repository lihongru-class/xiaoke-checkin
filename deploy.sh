#!/bin/sh
set -eu

# Publish the prebuilt site with its CloudBase settings and optimized assets.
mkdir -p dist/story-art dist/brand
cp index.html dist/
cp brand/* dist/brand/
cp story-art/*.webp story-art/*.mp3 story-art/*.wav dist/story-art/
