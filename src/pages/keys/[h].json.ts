/** One answer-key file per exam question, named by a salted hash (see src/lib/key-file.ts). */
import type { APIRoute, GetStaticPaths } from 'astro';
import { getExam } from '../../lib/exam';
import { keyFor } from '../../lib/exam-key';
import { keyFileName } from '../../lib/key-file';

export const getStaticPaths: GetStaticPaths = async () =>
  Promise.all(getExam().questions.map(async (q) => ({ params: { h: await keyFileName(q.id) }, props: { key: keyFor(q.id) } })));

export const GET: APIRoute = ({ props }) =>
  new Response(JSON.stringify(props.key), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
