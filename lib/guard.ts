import { HttpError } from './session.ts';
import { ShopError } from './shop.ts';
export const wrap = async <T,>(f: () => Promise<T> | T): Promise<T> => { try { return await f(); } catch (e) { if (e instanceof ShopError) throw new HttpError(e.status, e.message); throw e; } };
