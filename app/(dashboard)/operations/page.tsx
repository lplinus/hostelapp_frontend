import { redirect } from "next/navigation";

interface Props {
    readonly searchParams?: Promise<{ op?: string; stream?: string }>;
}

export default async function OperationsPage({ searchParams }: Props) {
    const sp = searchParams ? await searchParams : {};
    const targetOp = sp?.op || "calendar";
    const queryString = sp?.stream ? `?stream=${sp.stream}` : "";
    redirect(`/operations/${targetOp}${queryString}`);
}
