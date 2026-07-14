import { Project } from '../../projects/store/projectsSlice';
import {
  getGoogleApiDatabaseId,
  getServiceAccountConnectDatabaseId,
} from '../../projects/utils/firestoreDatabaseUtils';
import { electronService } from '../../../shared/services/electronService';

/**
 * List Firestore subcollection IDs under a document path.
 * Works for Google OAuth, service account, and emulator projects.
 */
export async function listSubcollections(
  project: Project,
  documentPath: string,
  firestoreDatabaseId?: string,
): Promise<string[]> {
  const electron = electronService.api;

  if (project.authMethod === 'google') {
    const res = await electron.googleListSubcollections({
      projectId: project.projectId,
      documentPath,
      databaseId: getGoogleApiDatabaseId(project, firestoreDatabaseId),
    });
    if (!res.success) throw new Error(res.error || 'Failed to list subcollections');
    return res.subcollections || [];
  }

  await electron.disconnectFirebase();
  if (project.authMethod === 'emulator') {
    const authHost = project.emulatorServices?.auth
      ? `${project.emulatorServices.auth.host}:${project.emulatorServices.auth.port}`
      : undefined;
    const storageHost = project.emulatorServices?.storage
      ? `${project.emulatorServices.storage.host}:${project.emulatorServices.storage.port}`
      : undefined;
    await electron.connectFirebase({
      projectId: project.projectId,
      emulatorHost: project.emulatorHost,
      authEmulatorHost: authHost,
      storageEmulatorHost: storageHost,
    });
  } else {
    await electron.connectFirebase({
      serviceAccountPath: project.serviceAccountPath || '',
      databaseId: getServiceAccountConnectDatabaseId(project, firestoreDatabaseId),
    });
  }

  const res = await electron.listSubcollections(documentPath);
  if (!res.success) throw new Error(res.error || 'Failed to list subcollections');
  return res.subcollections || [];
}

/** Split a Firestore path into breadcrumb segments with absolute paths. */
export function buildPathBreadcrumbs(collectionPath: string): { label: string; path: string; isCollection: boolean }[] {
  const parts = collectionPath.split('/').filter(Boolean);
  return parts.map((label, index) => {
    const path = parts.slice(0, index + 1).join('/');
    // Collection segments are at even indices (0-based): col / doc / col / doc
    return { label, path, isCollection: index % 2 === 0 };
  });
}
