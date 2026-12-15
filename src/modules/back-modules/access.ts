import { Request, Response, NextFunction } from "express";
import { firestore } from "../../config/firebase";
import { AuthenticatedRequest } from "../../middleware/authMiddleware";

/**
 * Quién puede ver el contenido de los módulos (URLs de videos, PDFs y bibliografía):
 * - admin: todo
 * - alumno: los módulos de las formaciones que tiene en cursos_asignados
 * - visitante: solo datos de catálogo (título, descripción, temas y títulos de cada contenido)
 */
export type ModuleViewer =
  | { kind: "anonymous" }
  | { kind: "admin" }
  | { kind: "student"; courseIds: Set<string>; moduleIds: Set<string> };

type ModuleData = Record<string, unknown> & { id: string };

// Campos de catálogo que puede ver cualquiera (lista blanca: un campo nuevo queda oculto hasta sumarlo acá)
const PUBLIC_MODULE_FIELDS = [
  "id_curso",
  "titulo",
  "descripcion",
  "temas",
  "lecciones",
  "orden",
  "estado",
  "fechaCreacion",
  "fechaActualizacion",
] as const;
const PUBLIC_CONTENT_FIELDS = ["titulo", "descripcion", "tipo_contenido", "duracion"] as const;

const pick = (source: Record<string, unknown>, fields: readonly string[]) => {
  const out: Record<string, unknown> = {};
  for (const field of fields) {
    if (source[field] !== undefined) out[field] = source[field];
  }
  return out;
};

export const toPublicModule = (module: ModuleData): ModuleData => {
  const contenido = Array.isArray(module.contenido)
    ? module.contenido
        .filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
        .map((item) => pick(item, PUBLIC_CONTENT_FIELDS))
    : [];
  return { id: module.id, ...pick(module, PUBLIC_MODULE_FIELDS), contenido };
};

export const canViewContent = (viewer: ModuleViewer, module: ModuleData): boolean => {
  if (viewer.kind === "admin") return true;
  if (viewer.kind === "anonymous") return false;
  const courseId = typeof module.id_curso === "string" ? module.id_curso : "";
  return viewer.moduleIds.has(module.id) || (!!courseId && viewer.courseIds.has(courseId));
};

export const presentModule = (viewer: ModuleViewer, module: ModuleData): ModuleData =>
  canViewContent(viewer, module) ? module : toPublicModule(module);

export const resolveViewer = async (req: Request): Promise<ModuleViewer> => {
  const uid = (req as Partial<AuthenticatedRequest>).user?.uid;
  if (!uid) return { kind: "anonymous" };

  const userDoc = await firestore.collection("users").doc(uid).get();
  const userData = userDoc.data();
  if (userData?.role === "admin") return { kind: "admin" };

  const courseIds = new Set<string>(
    (Array.isArray(userData?.cursos_asignados) ? userData.cursos_asignados : []).filter(
      (id: unknown): id is string => typeof id === "string" && id.length > 0
    )
  );

  // Un módulo puede estar en id_modulos de una formación distinta a su id_curso
  const moduleIds = new Set<string>();
  if (courseIds.size > 0) {
    const refs = [...courseIds].map((id) => firestore.collection("courses").doc(id));
    const courses = await firestore.getAll(...refs);
    for (const course of courses) {
      const ids = course.data()?.id_modulos;
      if (Array.isArray(ids)) {
        ids.filter((id: unknown): id is string => typeof id === "string").forEach((id) => moduleIds.add(id));
      }
    }
  }

  return { kind: "student", courseIds, moduleIds };
};

/** Las respuestas con contenido de un usuario no se guardan en cachés compartidas */
export const setModuleCacheHeaders = (res: Response, viewer: ModuleViewer) => {
  res.vary("Authorization");
  if (viewer.kind !== "anonymous") {
    res.set({
      "Cache-Control": "private, no-store, max-age=0",
      Pragma: "no-cache",
    });
  }
};

export const requireAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const viewer = await resolveViewer(req);
    if (viewer.kind !== "admin") {
      return res.status(403).json({ error: "No autorizado. Se requieren permisos de administrador." });
    }
    next();
  } catch (error) {
    console.error("requireAdmin (módulos) error:", error);
    return res.status(500).json({ error: "Error al validar permisos" });
  }
};
