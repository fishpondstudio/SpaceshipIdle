import { CloseButton, type MantineSize, Overlay, ScrollArea, Transition } from "@mantine/core";
import { useForceUpdate } from "@mantine/hooks";
import { cls, noop } from "@project/shared/src/utils/Helper";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { CloseModal, ShowModal } from "../game/Events";
import type { ShowModalEvent } from "../ui/common/PanelTypes";
import { useTypedEvent } from "./Hook";

interface OpenModal extends ShowModalEvent {
   key: number;
   closing?: boolean;
}

// Not a React state, because the game loop needs to know about a modal before it is rendered
let modals: OpenModal[] = [];

function getTopModal(): OpenModal | undefined {
   return modals.filter((modal) => !modal.closing).pop();
}

export function hasOpenModal(): boolean {
   return modals.length > 0;
}

export function hideModal(id?: number): void {
   CloseModal.emit(id);
}

export function tryDismissTopModal(): boolean {
   const modal = getTopModal();
   if (!modal?.dismissible) {
      return false;
   }
   hideModal(modal.id);
   return true;
}

interface ModalHandle {
   id: number;
   dismissible: boolean;
   close: () => void;
}

const ModalContext = createContext<ModalHandle>({ id: 0, dismissible: false, close: noop });

/** The modal that the component is in */
export function useModal(): ModalHandle {
   return useContext(ModalContext);
}

export function ModalManager(): React.ReactNode {
   const forceUpdate = useForceUpdate();
   const update = (newModals: OpenModal[]) => {
      modals = newModals;
      forceUpdate();
   };

   useTypedEvent(ShowModal, (event) => {
      if (event.replace !== undefined) {
         // The key stays the same, so that the new content appears without closing and opening again
         update(
            modals.map((modal) =>
               modal.id === event.replace && !modal.closing ? { ...event, key: modal.key } : modal,
            ),
         );
         return;
      }
      const name = event.Component.name;
      if (name.endsWith("SingletonModal") && modals.some((m) => m.Component.name === name && !m.closing)) {
         return;
      }
      update([...modals, { ...event, key: event.id }]);
   });

   useTypedEvent(CloseModal, (id) => {
      const target = id ?? getTopModal()?.id;
      update(modals.map((modal) => (modal.id === target ? { ...modal, closing: true } : modal)));
   });

   return modals.map((modal) => (
      <Modal
         key={modal.key}
         modal={modal}
         onClosed={() => {
            update(modals.filter((m) => m.key !== modal.key));
         }}
      />
   ));
}

function Modal({ modal, onClosed }: { modal: OpenModal; onClosed: () => void }): React.ReactNode {
   const { id, content, dismissible = false, closing = false } = modal;
   const [mounted, setMounted] = useState(false);
   // biome-ignore lint/correctness/useExhaustiveDependencies: only when it opens or closes
   useEffect(() => {
      if (closing && !mounted) {
         onClosed();
      } else {
         setMounted(!closing);
      }
   }, [closing]);
   const handle = useMemo(() => ({ id, dismissible, close: () => hideModal(id) }), [id, dismissible]);
   return (
      <Transition mounted={mounted} transition="fade" onExited={onClosed}>
         {(styles) => (
            <Overlay
               className={closing ? "modal-closing" : undefined}
               onMouseDown={(e) => {
                  if (e.target === e.currentTarget && dismissible) {
                     hideModal(id);
                  }
               }}
               style={styles}
            >
               <ModalContext.Provider value={handle}>{content}</ModalContext.Provider>
            </Overlay>
         )}
      </Transition>
   );
}

export function ModalComp({
   title,
   size = "md",
   children,
}: React.PropsWithChildren<{ title?: React.ReactNode; size?: MantineSize }>): React.ReactNode {
   const { dismissible, close } = useModal();
   return (
      <div className={cls("sf-frame modal", size)}>
         {title ? (
            <>
               <div className="row m10">
                  <div className="f1">{title}</div>
                  {dismissible ? <CloseButton onClick={close} /> : null}
               </div>
               <div className="divider" />
            </>
         ) : null}
         <ScrollArea.Autosize scrollbars="y" type="hover" className="modal-content">
            {children}
         </ScrollArea.Autosize>
      </div>
   );
}
