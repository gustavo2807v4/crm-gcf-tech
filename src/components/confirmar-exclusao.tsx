"use client";

import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { EstadoAcao } from "@/lib/estado-acao";

/**
 * Botão de excluir com confirmação. `acao` é uma Server Action já "amarrada"
 * ao id (ex.: excluirClienteAction.bind(null, cliente.id)).
 */
export function ConfirmarExclusao({
  acao,
  titulo,
  descricao,
  redirecionarPara,
  gatilho,
}: {
  acao: () => Promise<EstadoAcao>;
  titulo: string;
  descricao: ReactNode;
  /** Página para onde ir depois de excluir (ex.: a ficha volta para a lista). */
  redirecionarPara?: string;
  gatilho?: ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const [excluindo, iniciar] = useTransition();
  const router = useRouter();

  function confirmar() {
    iniciar(async () => {
      const resultado = await acao();
      if (resultado.ok) {
        toast.success(resultado.mensagem);
        setAberto(false);
        if (redirecionarPara) router.push(redirecionarPara);
      } else {
        toast.error(resultado.mensagem);
      }
    });
  }

  return (
    <AlertDialog open={aberto} onOpenChange={setAberto}>
      <AlertDialogTrigger asChild>
        {gatilho ?? (
          <Button variant="ghost" size="icon-sm" aria-label="Excluir">
            <Trash2Icon />
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{descricao}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={excluindo}>Cancelar</AlertDialogCancel>
          {/* Button comum (não AlertDialogAction) para o diálogo não fechar antes da resposta. */}
          <Button variant="destructive" onClick={confirmar} disabled={excluindo}>
            {excluindo ? "Excluindo…" : "Excluir"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
