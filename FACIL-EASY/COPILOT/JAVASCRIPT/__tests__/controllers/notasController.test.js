const notasController = require('../../controllers/notasController');
const db = require('../../config/database');
const { mockRequest, mockResponse } = require('../helpers/httpMocks');

describe('Notas Controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('agregarNota', () => {
    test('retorna 400 si la nota no se envía', async () => {
      const req = mockRequest({ params: { estudianteId: '1' }, body: {} });
      const res = mockResponse();
      await notasController.agregarNota(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    test('retorna 400 si la nota está fuera de rango', async () => {
      const req = mockRequest({ params: { estudianteId: '1' }, body: { nota: 150 } });
      const res = mockResponse();
      await notasController.agregarNota(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    test('retorna 404 si el estudiante no existe', async () => {
      jest.spyOn(db.pool, 'query').mockResolvedValueOnce({ rows: [] }); // verificar estudiante
      const req = mockRequest({ params: { estudianteId: '99' }, body: { nota: 80 } });
      const res = mockResponse();
      await notasController.agregarNota(req, res);
      expect(res.status).toHaveBeenCalledWith(404);
    });

    test('retorna 201 si agrega la nota', async () => {
      jest
        .spyOn(db.pool, 'query')
        .mockResolvedValueOnce({ rows: [{ id: 1, nombre: 'Ana' }] }) // estudiante existe
        .mockResolvedValueOnce({ rows: [{ id: 10, estudiante_id: 1, nota: 80 }] }); // insert nota
      const req = mockRequest({ params: { estudianteId: '1' }, body: { nota: 80 } });
      const res = mockResponse();
      await notasController.agregarNota(req, res);
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.payload.success).toBe(true);
    });
  });

  describe('calcularPromedio', () => {
    test('retorna estadísticas del estudiante', async () => {
      jest
        .spyOn(db.pool, 'query')
        .mockResolvedValueOnce({ rows: [{ id: 1, nombre: 'Ana' }] }) // estudiante
        .mockResolvedValueOnce({
          rows: [
            {
              id: 1,
              nombre: 'Ana',
              correo: 'ana@mail.com',
              promedio: 85.25,
              cantidad_notas: 4,
              nota_minima: 70,
              nota_maxima: 95,
            },
          ],
        });

      const req = mockRequest({ params: { estudianteId: '1' } });
      const res = mockResponse();
      await notasController.calcularPromedio(req, res);
      expect(res.payload.success).toBe(true);
      expect(res.payload.data).toEqual(
        expect.objectContaining({ promedio: 85.25, cantidad_notas: 4 })
      );
    });
  });

  describe('eliminarNota', () => {
    test('retorna 404 si no existe', async () => {
      jest.spyOn(db.pool, 'query').mockResolvedValueOnce({ rows: [] });
      const req = mockRequest({ params: { id: '999' } });
      const res = mockResponse();
      await notasController.eliminarNota(req, res);
      expect(res.status).toHaveBeenCalledWith(404);
    });
  });
});
