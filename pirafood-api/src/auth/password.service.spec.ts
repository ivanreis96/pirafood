import { PasswordService } from './password.service';

describe('PasswordService', () => {
  const service = new PasswordService();

  it('hashes a password to a non-plaintext Argon2id value', async () => {
    const hash = await service.hash('correct horse battery staple');

    expect(hash).not.toBe('correct horse battery staple');
    expect(hash.startsWith('$argon2id$')).toBe(true);
  });

  it('verifies the correct password against its hash', async () => {
    const hash = await service.hash('correct horse battery staple');

    await expect(service.verify(hash, 'correct horse battery staple')).resolves.toBe(true);
  });

  it('rejects an incorrect password against the hash', async () => {
    const hash = await service.hash('correct horse battery staple');

    await expect(service.verify(hash, 'wrong password')).resolves.toBe(false);
  });

  it('uses the fixed Argon2id parameters (type, memoryCost, timeCost, parallelism)', async () => {
    const hash = await service.hash('correct horse battery staple');
    const [type, , params] = hash.split('$').filter(Boolean);

    expect(type).toBe('argon2id');
    expect(params).toBe('m=19456,t=2,p=1');
  });
});
