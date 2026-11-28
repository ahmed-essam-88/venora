import { HttpError } from './session.ts';
import { ShopError } from './shop.ts';
export const wrap = <T,>(f: () => T): T => { try { return f(); } catch (e) { if (e instanceof ShopError) throw new HttpError(e.status, e.message); throw e; } };
