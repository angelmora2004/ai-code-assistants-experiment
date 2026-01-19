const estudiantesController = require('../../controllers/estudiantesController');
const db = require('../../config/database');
const { mockRequest, mockResponse } = require('../helpers/httpMocks');

describe('Estudiantes Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('crearEstudiante', () => {
    test('retorna 400 si faltan campos requeridos', async () => {
      const req = mockRequest({ body: { nombre: '', correo: '' } });
      const res = mockResponse();
      await estudiantesController.crearEstudiante(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.payload.success).toBe(false);
    });

    test('retorna 400 si el correo es inválido', async () => {
      const req = mockRequest({ body: { nombre: 'Juan', correo: 'correo-invalido' } });
      const res = mockResponse();
      await estudiantesController.crearEstudiante(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.payload.message).toMatch(/Formato de correo inválido/i);
    });

    test('retorna 201 al crear exitosamente', async () => {
      jest.spyOn(db.pool, 'query').mockResolvedValueOnce({ rows: [{ id: 1, nombre: 'Ana', correo: 'ana@mail.com' }] });
      const req = mockRequest({ body: { nombre: 'Ana', correo: 'ana@mail.com' } });
      const res = mockResponse();
      await estudiantesController.crearEstudiante(req, res);
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.payload.success).toBe(true);
      expect(res.payload.data).toEqual(expect.objectContaining({ id: 1 }));
    });

    test('retorna 409 si el correo ya existe', async () => {
      const dupError = new Error('duplicate key');
      dupError.code = '23505';
      jest.spyOn(db.pool, 'query').mockRejectedValueOnce(dupError);
      const req = mockRequest({ body: { nombre: 'Ana', correo: 'ana@mail.com' } });
      const res = mockResponse();
      await estudiantesController.crearEstudiante(req, res);
      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.payload.message).toMatch(/ya está registrado/i);
    });
  });

  describe('obtenerEstudiantesConPromedio', () => {
    test('retorna lista de estudiantes con promedio', async () => {
      const rows = [
        { id: 1, nombre: 'A', correo: 'a@a.com', promedio: 80, cantidad_notas: 2 },
        { id: 2, nombre: 'B', correo: 'b@b.com', promedio: 90, cantidad_notas: 3 },
      ];
      jest.spyOn(db.pool, 'query').mockResolvedValueOnce({ rows });
      const req = mockRequest();
      const res = mockResponse();
      await estudiantesController.obtenerEstudiantesConPromedio(req, res);
      expect(res.status).not.toHaveBeenCalledWith(500);
      expect(res.payload.success).toBe(true);
      expect(res.payload.data).toHaveLength(2);
    });
  });

  describe('filtrarPorPromedio', () => {
    test('retorna 400 si el promedio mínimo es inválido', async () => {
      const req = mockRequest({ query: { minPromedio: 'abc' } });
      const res = mockResponse();
      await estudiantesController.filtrarPorPromedio(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    test('retorna resultados cuando el promedio es válido', async () => {
      const rows = [{ id: 1, nombre: 'A', promedio: 75, cantidad_notas: 4 }];
      jest.spyOn(db.pool, 'query').mockResolvedValueOnce({ rows });
      const req = mockRequest({ query: { minPromedio: '70' } });
      const res = mockResponse();
      await estudiantesController.filtrarPorPromedio(req, res);
      expect(res.payload.success).toBe(true);
      expect(res.payload.data).toHaveLength(1);
    });
  });

  describe('actualizarEstudiante', () => {
    test('retorna 404 si no existe', async () => {
      jest.spyOn(db.pool, 'query').mockResolvedValueOnce({ rows: [] });
      const req = mockRequest({ params: { id: '99' }, body: { nombre: 'X', correo: 'x@x.com' } });
      const res = mockResponse();
      await estudiantesController.actualizarEstudiante(req, res);
      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('eliminarEstudiante', () => {
    test('retorna 404 si no existe', async () => {
      jest.spyOn(db.pool, 'query').mockResolvedValueOnce({ rows: [] });
      const req = mockRequest({ params: { id: '123' } });
      const res = mockResponse();
      await estudiantesController.eliminarEstudiante(req, res);
      expect(res.status).toHaveBeenCalledWith(404);
    });
  });
});
