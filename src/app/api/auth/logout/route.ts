import { NextResponse } from 'next/server';
import { revokeCmsSessionToken } from '../../../../lib/password-auth.ts';

export async function POST(req: Request) {
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      await revokeCmsSessionToken(token);
    }
  }
  return NextResponse.json({ success: true });
}
