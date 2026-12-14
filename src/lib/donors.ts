import { db } from './db';
import { C, fromSnap, type DonorDoc } from './models';

/** يحذف ملف المتبرع ورقميه وبلاغاته وسجل تبرعاته (يُستخدم أيضاً من لوحة الإدارة) */
export async function deleteDonorData(donorId: string): Promise<DonorDoc | null> {
  const fs = await db();
  const ref = fs.collection(C.donors).doc(donorId);
  const donor = fromSnap<DonorDoc>(await ref.get());
  const [reports, donations] = await Promise.all([
    fs.collection(C.reports).where('donorId', '==', donorId).get(),
    fs.collection(C.donations).where('donorId', '==', donorId).get(),
  ]);
  const refs = [...reports.docs.map((d) => d.ref), ...donations.docs.map((d) => d.ref)];
  if (donor) {
    refs.push(ref, fs.collection(C.phones).doc(donor.phone));
    if (donor.phone2) refs.push(fs.collection(C.phones).doc(donor.phone2));
  }
  for (let i = 0; i < refs.length; i += 400) {
    const batch = fs.batch();
    refs.slice(i, i + 400).forEach((r) => batch.delete(r));
    await batch.commit();
  }
  return donor;
}
