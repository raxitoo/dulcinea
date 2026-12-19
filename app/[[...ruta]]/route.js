import { atenderHTTP } from '../../nube/http.mjs'
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export function GET(req){return atenderHTTP(req)}
export function POST(req){return atenderHTTP(req)}
