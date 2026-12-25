import { Request, Response, NextFunction } from "express";
import { firestore } from "../config/firebase";
import { AuthenticatedRequest } from "./authMiddleware";

/** true si el usuario logueado (req.user, puesto por authMiddleware) tiene rol admin */
export const isAdminRequest = async (req: Request): Promise<boolean> => {
  const uid = (req as Partial<AuthenticatedRequest>).user?.uid;
  if (!uid) return false;
  const userDoc = await firestore.collection("users").doc(uid).get();
  return userDoc.data()?.role === "admin";
};

/** Usar después de authMiddleware: corta con 403 si el usuario no es admin */
export const requireAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!(await isAdminRequest(req))) {
      return res.status(403).json({ error: "No autorizado. Se requieren permisos de administrador." });
    }
    next();
  } catch (error) {
    console.error("requireAdmin error:", error);
    return res.status(500).json({ error: "Error al validar permisos" });
  }
};

/**
 * Usar después de authMiddleware en rutas /:id de usuarios: deja pasar al admin o al propio usuario.
 * Marca res.locals.isAdmin para que el controller limite lo que puede cambiar un alumno.
 */
export const requireSelfOrAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const uid = (req as Partial<AuthenticatedRequest>).user?.uid;
    const isAdmin = await isAdminRequest(req);
    res.locals.isAdmin = isAdmin;
    if (!isAdmin && (!uid || uid !== req.params.id)) {
      return res.status(403).json({ error: "No podés modificar los datos de otro usuario" });
    }
    next();
  } catch (error) {
    console.error("requireSelfOrAdmin error:", error);
    return res.status(500).json({ error: "Error al validar permisos" });
  }
};
