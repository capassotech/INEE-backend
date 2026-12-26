import { Router } from "express";
import { 
    getPreguntaById, 
    testVocacional, 
    sendPartialResponse, 
    getAllPreguntas, 
    getRespuestaById, 
    getAllRespuestas, 
    getPerfiles, 
    createPregunta,
    updatePregunta,
    updateRespuesta,
    createPerfil,
    updatePerfil,
    deletePerfil,
    getPerfilById,
    deletePregunta,
} from "./controller";
import { authMiddleware } from "../../middleware/authMiddleware";
import { requireAdmin } from "../../middleware/requireAdmin";


const router = Router();

// Lectura de preguntas, respuestas y perfiles: pública (no tiene datos de usuarios)
// Creación, edición y borrado: solo admin
router.get('/preguntas/:id', getPreguntaById);

router.get('/preguntas', getAllPreguntas);

router.post('/preguntas', authMiddleware, requireAdmin, createPregunta);

router.put('/preguntas/:id', authMiddleware, requireAdmin, updatePregunta);

router.delete('/preguntas/:id', authMiddleware, requireAdmin, deletePregunta);

router.get('/respuestas/:id', getRespuestaById);

router.get('/respuestas', getAllRespuestas);

router.put('/respuestas/:id', authMiddleware, requireAdmin, updateRespuesta);

// Resultado y respuestas parciales: siempre del usuario logueado
router.post('/', authMiddleware, testVocacional);

router.post('/enviar-respuesta-parcial/:uid', authMiddleware, sendPartialResponse);

router.get('/perfiles', getPerfiles);

router.get('/perfiles/:id', getPerfilById);

router.post('/perfiles', authMiddleware, requireAdmin, createPerfil);

router.put('/perfiles/:id', authMiddleware, requireAdmin, updatePerfil);

router.delete('/perfiles/:id', authMiddleware, requireAdmin, deletePerfil);

export default router;