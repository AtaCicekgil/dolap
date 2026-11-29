import { router } from 'expo-router';
import { insertItem } from '@/db/repo';
import { Screen } from '@/ui/components';
import { emptyItem, ItemForm } from '@/ui/ItemForm';

export default function NewItem() {
  return (
    <Screen>
      <ItemForm
        initial={emptyItem()}
        submitLabel="Dolabıma ekle"
        onSubmit={async (v) => {
          await insertItem(v);
          router.back();
        }}
      />
    </Screen>
  );
}
