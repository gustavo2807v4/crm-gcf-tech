"use client";

import { type ReactNode, useState } from "react";
import { salvarCliente } from "@/app/(painel)/clientes/actions";
import { Campo, propsDoInput } from "@/components/form/campo";
import { SelectCampo } from "@/components/form/select-campo";
import { useFormulario } from "@/components/form/use-formulario";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Cliente } from "@/generated/prisma/client";
import { paraISO } from "@/lib/datas";
import { ROTULO_STATUS_CLIENTE } from "@/lib/rotulos";

const OPCOES_STATUS = Object.entries(ROTULO_STATUS_CLIENTE).map(([valor, rotulo]) => ({
  valor,
  rotulo,
}));

/** Diálogo de cadastro/edição. Sem `cliente` = novo; com = editar. */
export function FormCliente({ cliente, gatilho }: { cliente?: Cliente; gatilho: ReactNode }) {
  const [aberto, setAberto] = useState(false);

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>{gatilho}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{cliente ? "Editar cliente" : "Novo cliente"}</DialogTitle>
          <DialogDescription>Dados de contato e situação comercial.</DialogDescription>
        </DialogHeader>
        {/* O formulário só existe com o diálogo aberto: reabrir = campos limpos. */}
        {aberto && <Campos cliente={cliente} aoSalvar={() => setAberto(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function Campos({ cliente, aoSalvar }: { cliente?: Cliente; aoSalvar: () => void }) {
  // .bind "fixa" o primeiro argumento (id) da Server Action.
  const acao = salvarCliente.bind(null, cliente?.id ?? null);
  const { onSubmit, enviando, erros } = useFormulario(acao, aoSalvar);

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo nome="nome" rotulo="Nome do contato *" erro={erros.nome}>
          <Input {...propsDoInput("nome", erros.nome)} defaultValue={cliente?.nome} autoFocus />
        </Campo>
        <Campo nome="empresa" rotulo="Empresa" erro={erros.empresa}>
          <Input {...propsDoInput("empresa", erros.empresa)} defaultValue={cliente?.empresa ?? ""} />
        </Campo>
        <Campo nome="segmento" rotulo="Segmento" erro={erros.segmento}>
          <Input
            {...propsDoInput("segmento", erros.segmento)}
            defaultValue={cliente?.segmento ?? ""}
            placeholder="Ex.: oficina de motos"
          />
        </Campo>
        <Campo nome="status" rotulo="Status" erro={erros.status}>
          <SelectCampo
            nome="status"
            opcoes={OPCOES_STATUS}
            valorInicial={cliente?.status ?? "prospect"}
            invalido={!!erros.status}
          />
        </Campo>
        <Campo nome="whatsapp" rotulo="WhatsApp" erro={erros.whatsapp}>
          <Input
            {...propsDoInput("whatsapp", erros.whatsapp)}
            defaultValue={cliente?.whatsapp ?? ""}
            placeholder="(48) 99999-9999"
            inputMode="tel"
          />
        </Campo>
        <Campo nome="email" rotulo="E-mail" erro={erros.email}>
          <Input
            {...propsDoInput("email", erros.email)}
            type="email"
            defaultValue={cliente?.email ?? ""}
          />
        </Campo>
        <Campo nome="clienteDesde" rotulo="Cliente desde" erro={erros.clienteDesde}>
          <Input
            {...propsDoInput("clienteDesde", erros.clienteDesde)}
            type="date"
            defaultValue={cliente?.clienteDesde ? paraISO(cliente.clienteDesde) : ""}
          />
        </Campo>
      </div>
      <Campo nome="observacoes" rotulo="Observações" erro={erros.observacoes}>
        <Textarea
          {...propsDoInput("observacoes", erros.observacoes)}
          defaultValue={cliente?.observacoes ?? ""}
          rows={3}
        />
      </Campo>
      <DialogFooter>
        <Button type="submit" disabled={enviando}>
          {enviando ? "Salvando…" : "Salvar"}
        </Button>
      </DialogFooter>
    </form>
  );
}
