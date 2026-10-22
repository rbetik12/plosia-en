// Hands out a ready-made .env to workshop participants.
import fs from 'node:fs';
import { Router } from 'express';
import { config } from '../config.mjs';
import { notFound } from '../lib/errors.mjs';

export const pages = Router();

// The host puts the participants' .env into public/.env (it never goes into git),
// and participants fetch it over the network: curl -o .env http://<host address>:3000/env
const sharedEnv = `${config.root}public/.env`;

pages.get('/env', (req, res, next) => {
  if (!fs.existsSync(sharedEnv)) return next(notFound('The host has not published the .env yet: put it in public/.env'));
  res.download(sharedEnv, '.env', { dotfiles: 'allow' });
});
