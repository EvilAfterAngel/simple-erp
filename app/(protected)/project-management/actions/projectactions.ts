// app\(protected)\project-management\actions\projectactions.ts
'use server';

import { apiFetch } from '../../HR/payroll-management/actions/server-fetch';
import { BudgetRequisition, BudgetRequisitionCreatePayload, Project, ProjectCreatePayload, ProjectEntry, ProjectEntryCreatePayload } from '../types/projecttypes';

export interface ApiError {
  message: string;
  details?: Record<string, string[]>;
}

export async function getProjects(params?: URLSearchParams): Promise<{ results: Project[], count: number }> {
  try {
    const url = params ? `projects/projects/?${params.toString()}` : 'projects/projects/';
    const response = await apiFetch(url);
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || errorData.error || 'Failed to fetch projects');
    }
    
    const data = await response.json();
    
    // Handle both paginated and non-paginated responses
    if (Array.isArray(data)) {
      return { results: data, count: data.length };
    } else if (data.results && Array.isArray(data.results)) {
      return { 
        results: data.results as Project[], 
        count: data.count || data.results.length 
      };
    }
    
    console.warn('Unexpected response format from projects API:', data);
    return { results: [], count: 0 };
  } catch (error) {
    console.error('Error fetching projects:', error);
    throw error;
  }
}

export async function createProject(payload: ProjectCreatePayload): Promise<Project> {
  try {
    const response = await apiFetch('projects/projects/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      
      // Handle validation errors
      if (typeof errorData === 'object' && !errorData.detail) {
        const validationErrors = Object.entries(errorData)
          .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`)
          .join('; ');
        throw new Error(`Validation failed: ${validationErrors}`);
      }
      
      throw new Error(errorData.detail || errorData.error || 'Failed to create project');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error creating project:', error);
    throw error;
  }
}

export async function approveProject(projectId: number): Promise<Project> {
  try {
    const response = await apiFetch(`projects/projects/${projectId}/approve/`, {
      method: 'POST',
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || errorData.detail || `Failed to approve project ${projectId}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`Error approving project ${projectId}:`, error);
    throw error;
  }
}

export async function endProject(projectId: number): Promise<{ status: string }> {
  try {
    const response = await apiFetch(`projects/projects/${projectId}/end/`, {
      method: 'POST',
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || errorData.detail || `Failed to end project ${projectId}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`Error ending project ${projectId}:`, error);
    throw error;
  }
}

export async function deleteProject(projectId: number, reason: string): Promise<void> {
  try {
    // Note: Your backend expects DELETE at the project detail endpoint
    // and expects the reason in the request body
    const response = await apiFetch(`projects/projects/${projectId}/`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ reason }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      
      // Handle the specific validation error from your backend
      if (errorData.detail && errorData.detail.includes('Cannot delete project with remaining funds')) {
        throw new Error('Cannot delete project with remaining funds. Please transfer funds out first or ensure funding source is set.');
      }
      
      throw new Error(errorData.detail || errorData.error || `Failed to delete project ${projectId}`);
    }
  } catch (error) {
    console.error(`Error deleting project ${projectId}:`, error);
    throw error;
  }
}

export async function restoreProject(projectId: number): Promise<Project> {
  try {
    const response = await apiFetch(`projects/projects/${projectId}/restore/`, {
      method: 'POST',
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || errorData.detail || `Failed to restore project ${projectId}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`Error restoring project ${projectId}:`, error);
    throw error;
  }
}

// Additional useful actions
export async function getProjectDetails(projectId: number): Promise<Project> {
  try {
    const response = await apiFetch(`projects/projects/${projectId}/`);
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || errorData.error || `Failed to fetch project ${projectId}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`Error fetching project ${projectId}:`, error);
    throw error;
  }
}

export async function updateProject(projectId: number, payload: Partial<ProjectCreatePayload>): Promise<Project> {
  try {
    const response = await apiFetch(`projects/projects/${projectId}/`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || errorData.error || `Failed to update project ${projectId}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`Error updating project ${projectId}:`, error);
    throw error;
  }
}
export const getProjectById = getProjectDetails; // You already have this function

// Budget Requisition Functions
export async function getBudgetRequisitions(params?: URLSearchParams): Promise<{ results: BudgetRequisition[], count: number }> {
  try {
    const url = params ? `projects/requisitions/?${params.toString()}` : 'projects/requisitions/';
    const response = await apiFetch(url);
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || errorData.error || 'Failed to fetch budget requisitions');
    }
    
    const data = await response.json();
    
    // Handle both paginated and non-paginated responses
    if (Array.isArray(data)) {
      return { results: data, count: data.length };
    } else if (data.results && Array.isArray(data.results)) {
      return { 
        results: data.results as BudgetRequisition[], 
        count: data.count || data.results.length 
      };
    }
    
    console.warn('Unexpected response format from requisitions API:', data);
    return { results: [], count: 0 };
  } catch (error) {
    console.error('Error fetching budget requisitions:', error);
    throw error;
  }
}

export async function createBudgetRequisition(payload: BudgetRequisitionCreatePayload): Promise<BudgetRequisition> {
  try {
    const response = await apiFetch('projects/requisitions/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      
      // Handle validation errors
      if (typeof errorData === 'object' && !errorData.detail) {
        const validationErrors = Object.entries(errorData)
          .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`)
          .join('; ');
        throw new Error(`Validation failed: ${validationErrors}`);
      }
      
      throw new Error(errorData.detail || errorData.error || 'Failed to create budget requisition');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error creating budget requisition:', error);
    throw error;
  }
}

export async function approveRequisition(requisitionId: number): Promise<BudgetRequisition> {
  try {
    const response = await apiFetch(`projects/requisitions/${requisitionId}/approve/`, {
      method: 'POST',
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || errorData.detail || `Failed to approve requisition ${requisitionId}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`Error approving requisition ${requisitionId}:`, error);
    throw error;
  }
}

export async function rejectRequisition(requisitionId: number): Promise<BudgetRequisition> {
  try {
    const response = await apiFetch(`projects/requisitions/${requisitionId}/reject/`, {
      method: 'POST',
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || errorData.detail || `Failed to reject requisition ${requisitionId}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`Error rejecting requisition ${requisitionId}:`, error);
    throw error;
  }
}

export async function disburseRequisition(requisitionId: number): Promise<BudgetRequisition> {
  try {
    const response = await apiFetch(`projects/requisitions/${requisitionId}/disburse/`, {
      method: 'POST',
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || errorData.detail || `Failed to mark requisition as disbursed ${requisitionId}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`Error disbursing requisition ${requisitionId}:`, error);
    throw error;
  }
}

// Project Entry Functions
export async function getProjectEntries(params: URLSearchParams): Promise<{ 
    results: ProjectEntry[], 
    count: number 
}> {
    try {
        const response = await apiFetch(`projects/entries/?${params.toString()}`);
        const data = await response.json();
        
        // Handle both paginated and non-paginated responses
        if (Array.isArray(data)) {
            return { results: data, count: data.length };
        } else if (data.results && Array.isArray(data.results)) {
            return { 
                results: data.results as ProjectEntry[], 
                count: data.count || data.results.length 
            };
        }
        
        return { results: [], count: 0 };
    } catch (error) {
        console.error('Error fetching project entries:', error);
        throw error;
    }
}

export async function createProjectEntry(payload: ProjectEntryCreatePayload): Promise<ProjectEntry> {
  try {
    const response = await apiFetch('projects/entries/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      
      // Handle validation errors
      if (typeof errorData === 'object' && !errorData.detail) {
        const validationErrors = Object.entries(errorData)
          .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`)
          .join('; ');
        throw new Error(`Validation failed: ${validationErrors}`);
      }
      
      throw new Error(errorData.detail || errorData.error || 'Failed to create project entry');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error creating project entry:', error);
    throw error;
  }
}

// Get single requisition by ID
export async function getRequisitionById(requisitionId: number): Promise<BudgetRequisition> {
  try {
    const response = await apiFetch(`projects/requisitions/${requisitionId}/`);
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || errorData.error || `Failed to fetch requisition ${requisitionId}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`Error fetching requisition ${requisitionId}:`, error);
    throw error;
  }
}

// Update requisition
export async function updateRequisition(requisitionId: number, payload: Partial<BudgetRequisitionCreatePayload>): Promise<BudgetRequisition> {
  try {
    const response = await apiFetch(`projects/requisitions/${requisitionId}/`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || errorData.error || `Failed to update requisition ${requisitionId}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error(`Error updating requisition ${requisitionId}:`, error);
    throw error;
  }
}