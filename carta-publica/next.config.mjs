import {verificarCatalogo} from './validar.mjs'
verificarCatalogo()
export default {
 skipTrailingSlashRedirect:true,poweredByHeader:false,
 async headers(){
  return [
   {source:'/:dir(assets|carta)/:name*.:ext(ttf|jpg|png)',headers:[{key:'Cache-Control',value:'public, max-age=86400'}]},
   {source:'/:dir(assets|carta)/:name*.:ext(css|js|json)',headers:[{key:'Cache-Control',value:'public, max-age=0, must-revalidate'}]}
  ]
 }
}
