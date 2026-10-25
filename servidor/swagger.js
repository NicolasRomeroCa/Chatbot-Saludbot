import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'SIVFI SaludBot API',
      version: '1.0.0',
      description:
        'API REST para el sistema de gestión de citas médicas SaludBot — Puente Aranda, Bogotá',
      contact: {
        name: 'Nicolás Andrés Romero Carreño',
        email: 'naromero1801@gmail.com',
      },
    },
    servers: [
  { url: 'https://sivfi-servidor.onrender.com', description: 'Servidor producción' },
  { url: 'http://localhost:5000', description: 'Servidor local' }
],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./routes/*.js'],
};

export const specs = swaggerJsdoc(options);
