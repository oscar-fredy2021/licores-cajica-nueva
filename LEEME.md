# Licores Cajicá — tienda y panel (prototipo)

- `index.html` — tienda pública
- `admin.html` — panel de administración (entra con el usuario y la clave que ya están creados)
- `js/data.js` — catálogo inicial (sin precios por ahora; se cargan cuando llegue la lista actualizada)
- `js/core.js` — acceso a datos. Es el único archivo que habla con el almacenamiento: para pasar a una base de datos en línea (Supabase o Firebase) se cambia solo `DB`.
- `img/` — logo y fotos de productos

## Cómo está guardado todo hoy
Los datos (productos, precios, temporadas, pedidos, cotizaciones, recibos) viven en el navegador donde se usa el panel (localStorage).
Por eso:
1. Los cambios que haga en el panel solo se ven en ESE navegador.
2. Los pedidos de los clientes llegan por WhatsApp; en el panel solo aparecen si el cliente usó el mismo navegador.
3. Descargue una copia desde Ajustes → "Descargar copia" con frecuencia.

Para que los cambios del panel los vea todo el mundo y los pedidos lleguen de cualquier celular, hay que conectar una base de datos en línea. Ese es el siguiente paso.

## Publicar
Es una página estática: se puede subir a GitHub Pages (el repositorio actual ya usa el dominio www.licorescajica.com.co con el archivo CNAME, que hay que conservar).
