import {generateKeyPairSync} from 'node:crypto'

// El servidor solo publica la clave pública. No existe una operación de escritura desde la web.
export async function recepcion(q){
 const [fila]=await q('SELECT publica, aplicado FROM recepcion WHERE id=1 FOR UPDATE')
 if(fila.aplicado)return 'Recepción cerrada'
 if(fila.publica)return fila.publica
 const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048,
  publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}})
 await q('UPDATE recepcion SET publica=$1, privada=$2 WHERE id=1',publicKey,privateKey)
 return publicKey
}
