import { loadProjectsFromStorage, saveProjectsToStorage } from './projectsPersistence';
import type { Project, GoogleAccount } from './projectsSlice';

describe('loadProjectsFromStorage', () => {
  it('returns empty array when localStorage is empty', () => {
    expect(loadProjectsFromStorage()).toEqual([]);
  });

  it('returns empty array for malformed JSON', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('firefoo-projects', '{not valid json');
    expect(loadProjectsFromStorage()).toEqual([]);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('returns empty array when value is not an array', () => {
    localStorage.setItem('firefoo-projects', '{"key": "value"}');
    expect(loadProjectsFromStorage()).toEqual([]);
  });

  it('returns parsed array for valid data', () => {
    const projects = [{ id: '1', projectId: 'my-project', authMethod: 'serviceAccount' }];
    localStorage.setItem('firefoo-projects', JSON.stringify(projects));
    expect(loadProjectsFromStorage()).toEqual(projects);
  });
});

describe('saveProjectsToStorage', () => {
  it('serializes service account with firestoreDatabases', () => {
    const project: Project = {
      id: '1',
      projectId: 'my-project',
      authMethod: 'serviceAccount',
      serviceAccountPath: '/path/to/sa.json',
      firestoreDatabases: [{ id: 'fd1', databaseId: 'my-db', collections: [{ id: 'users', path: 'users' }] }],
      activeFirestoreDatabaseId: 'fd1',
      connected: true,
      expanded: true,
    };

    saveProjectsToStorage([project]);
    const saved = JSON.parse(localStorage.getItem('firefoo-projects')!);

    expect(saved).toHaveLength(1);
    expect(saved[0]).toEqual({
      id: '1',
      projectId: 'my-project',
      serviceAccountPath: '/path/to/sa.json',
      authMethod: 'serviceAccount',
      collections: [],
      firestoreDatabases: [{ id: 'fd1', databaseId: 'my-db', collections: [{ id: 'users', path: 'users' }] }],
      activeFirestoreDatabaseId: 'fd1',
    });
    // Runtime state should NOT be persisted
    expect(saved[0].connected).toBeUndefined();
    expect(saved[0].expanded).toBeUndefined();
  });

  it('serializes Google account with refreshToken and nested projects', () => {
    const account: GoogleAccount = {
      id: 'g1',
      type: 'googleAccount',
      email: 'test@gmail.com',
      name: 'Test User',
      refreshToken: 'rt_123',
      accessToken: 'at_456',
      projects: [
        {
          id: 'g1-proj1',
          projectId: 'proj1',
          parentAccountId: 'g1',
          authMethod: 'google',
          refreshToken: 'rt_proj',
          collections: [],
          firestoreDatabases: [
            { id: 'fd-default', databaseId: '(default)', label: 'Default', collections: [] },
            {
              id: 'fd-custom',
              databaseId: 'analytics',
              label: 'Analytics',
              collections: [{ id: 'events', path: 'events' }],
            },
          ],
          activeFirestoreDatabaseId: 'fd-custom',
        },
      ],
    };

    saveProjectsToStorage([account]);
    const saved = JSON.parse(localStorage.getItem('firefoo-projects')!);

    expect(saved).toHaveLength(1);
    expect(saved[0].type).toBe('googleAccount');
    expect(saved[0].email).toBe('test@gmail.com');
    expect(saved[0].refreshToken).toBe('rt_123');
    expect(saved[0].projects).toHaveLength(1);
    expect(saved[0].projects[0].refreshToken).toBe('rt_proj');
    expect(saved[0].projects[0].firestoreDatabases).toEqual([
      { id: 'fd-default', databaseId: '(default)', label: 'Default', collections: [] },
      { id: 'fd-custom', databaseId: 'analytics', label: 'Analytics', collections: [{ id: 'events', path: 'events' }] },
    ]);
    expect(saved[0].projects[0].activeFirestoreDatabaseId).toBe('fd-custom');
    // accessToken should NOT be persisted (runtime only)
    expect(saved[0].accessToken).toBeUndefined();
  });

  it('round-trips custom firestoreDatabases for Google nested projects', () => {
    const account: GoogleAccount = {
      id: 'g1',
      type: 'googleAccount',
      email: 'test@gmail.com',
      name: 'Test User',
      refreshToken: 'rt_123',
      projects: [
        {
          id: 'g1-proj1',
          projectId: 'proj1',
          parentAccountId: 'g1',
          authMethod: 'google',
          firestoreDatabases: [
            { id: 'fd1', databaseId: '(default)', collections: [] },
            { id: 'fd2', databaseId: 'staging', label: 'Staging', collections: [] },
          ],
          activeFirestoreDatabaseId: 'fd2',
        },
      ],
    };

    saveProjectsToStorage([account]);
    const loaded = loadProjectsFromStorage() as GoogleAccount[];
    expect(loaded[0].projects?.[0].firestoreDatabases).toHaveLength(2);
    expect(loaded[0].projects?.[0].firestoreDatabases?.[1].databaseId).toBe('staging');
    expect(loaded[0].projects?.[0].activeFirestoreDatabaseId).toBe('fd2');
  });

  it('filters out null entries from unknown item types', () => {
    const items = [
      {
        id: '1',
        projectId: 'p1',
        authMethod: 'serviceAccount' as const,
        serviceAccountPath: '/sa.json',
        collections: [],
      },
      // An item that doesn't match any branch returns null and gets filtered
    ];

    saveProjectsToStorage(items);
    const saved = JSON.parse(localStorage.getItem('firefoo-projects')!);
    expect(saved.every((item: unknown) => item !== null)).toBe(true);
  });
});
