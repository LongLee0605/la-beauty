import { validateProduction } from './config.js'

validateProduction()
const { createApp } = await import('./app.js')
const port = Number(process.env.PORT ?? 4000)
createApp().listen(port, '0.0.0.0', () => console.log('Lá Beauty API · port ' + port))
