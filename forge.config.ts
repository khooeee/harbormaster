import type { ForgeConfig } from '@electron-forge/shared-types';
import { MakerDeb } from '@electron-forge/maker-deb';
import { MakerDMG } from '@electron-forge/maker-dmg';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { VitePlugin } from '@electron-forge/plugin-vite';
import { FuseV1Options, FuseVersion } from '@electron/fuses';
import { join } from 'node:path';
import { adHocSignApp } from './scripts/ad-hoc-sign-app.mjs';

const signingIdentity = process.env.SKIPPER_SIGNING_IDENTITY;

const config: ForgeConfig = {
  packagerConfig: {
    asar: true,
    // Signs after the fuses are set, and enables the hardened runtime that notarization needs.
    osxSign: signingIdentity ? {
      identity: signingIdentity,
      keychain: process.env.SKIPPER_SIGNING_KEYCHAIN,
      continueOnError: false,
    } : undefined,
    name: 'Skipper',
    icon: './assets/icon',
    // The app starts `~/skipper/datasets` with a copy of these.
    extraResource: ['./samples'],
  },
  plugins: [
    new VitePlugin({
      build: [
        {
          entry: 'src/main.ts',
          config: 'vite.main.config.ts',
          target: 'main',
        },
        {
          entry: 'src/preload.ts',
          config: 'vite.preload.config.ts',
          target: 'preload',
        },
      ],
      renderer: [
        {
          name: 'main_window',
          config: 'vite.renderer.config.ts',
        },
      ],
    }),
    // Switches off Electron features Skipper does not use, so the signed app only runs its own code.
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
  makers: [
    new MakerDMG({ icon: './assets/icon.icns' }, ['darwin']),
    new MakerDeb({
      options: {
        // Matches `packagerConfig.name`; the maker defaults to the lowercase package name.
        bin: 'Skipper',
        icon: './assets/icon.png',
      },
    }, ['linux']),
  ],
  hooks: {
    // Local builds have no Developer ID, so seal them with an ad-hoc signature instead.
    postPackage: async (_config, { platform, outputPaths }) => {
      if (platform !== 'darwin' || signingIdentity) return;
      for (const outputPath of outputPaths) adHocSignApp(join(outputPath, 'Skipper.app'));
    },
  },
};

export default config;
