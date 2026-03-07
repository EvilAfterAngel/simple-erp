'use server';

import { apiFetch } from '../../HR/payroll-management/actions/server-fetch';
import { ProjectEntryCreatePayload } from '../types/projecttypes';

export async function getProjectEntries(params: URLSearchParams): Promise<{ results: any[], count: number }> {
    try {
        const response = await apiFetch(`projects/entries/?${params.toString()}`);
        return await response.json();
    } catch (error) {
        console.error('Error fetching project entries:', error);
        throw error;
    }
}

export async function createProjectEntry(payload: ProjectEntryCreatePayload) {
    try {
        const response = await apiFetch('projects/entries/', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
        return await response.json();
    } catch (error) {
        console.error('Error creating project entry:', error);
        throw error;
    }
}