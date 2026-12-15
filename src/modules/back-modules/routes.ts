import { Router } from "express";
import { getBackModules, getBackModuleById, createBackModule, updateBackModule, deleteBackModule } from "./controller";
import { validateBody, validateMultiple, basicSanitization } from "../../middleware/zodValidation";
import { ModuleSchema, UpdateModuleSchema } from "../../types/modules";
import { authMiddleware, optionalAuthMiddleware } from "../../middleware/authMiddleware";
import { requireAdmin } from "./access";

const router = Router();

// Lectura: sin login devuelve solo catálogo; el contenido lo ven el alumno inscripto y el admin
router.get('/', optionalAuthMiddleware, getBackModules);
router.get('/:id', optionalAuthMiddleware, getBackModuleById);

// Escritura: solo admin
router.post('/', 
    authMiddleware,
    requireAdmin,
    basicSanitization,
    validateBody(ModuleSchema),
    createBackModule
);

router.put('/:id', 
    authMiddleware,
    requireAdmin,
    basicSanitization,
    validateMultiple({
        body: UpdateModuleSchema
    }),
    updateBackModule
);

router.delete('/:id', authMiddleware, requireAdmin, deleteBackModule);

export default router;
