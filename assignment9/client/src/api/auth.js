import {apiRequest} from './request';

export async function registerUser(email, password){
    const {data} = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: {email, password},
    });
    return data;
}
export async function loginUser(email, password){
    const {data} = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: {email, password},
    });
    return data;
}

export async function fetchMe(signal){
    const {data} = await apiRequest('/api/me', {signal });
    return data;
}