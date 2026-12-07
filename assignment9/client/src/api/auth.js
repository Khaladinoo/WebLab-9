import {apiRequest} from './request';

export async function registerUser(email, password){
    const {data} = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: {email, password},
    });
    return data;
}