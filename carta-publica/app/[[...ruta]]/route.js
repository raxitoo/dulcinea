import menu from '../../index.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export function GET(req){return menu.fetch(req)}
export function POST(req){return menu.fetch(req)}
