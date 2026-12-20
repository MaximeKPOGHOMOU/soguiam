import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { ToastService } from '../../services/toasts.service';


@Component({
  selector: 'app-contact-section',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './contact-section.html',
  styleUrl: './contact-section.scss'
})
export class ContactSectionComponent {
  private toast = inject(ToastService); // 👈 Injection du service

  readonly sending = signal(false);
  // ❌ Supprimé : readonly submitted = signal(false); (géré par le toast global)

  model = { nom: '', email: '', telephone: '', sujet: '', message: '' };

  coordonnees = [
    { label: 'Adresse', value: 'Conakry, Guinée', icon: 'pin' },
    { label: 'Téléphone', value: '+224 622 25 08 66', icon: 'phone' },
    { label: 'Email', value: 'contact@soguiam.com', icon: 'mail' },
    { label: 'Horaires', value: 'Lun - Ven : 8h - 18h', icon: 'clock' },
  ];

  sujets = ['Achat de terrain', 'Investissement', 'Construction', 'Autre'];

  async onSubmit(form: NgForm) {
    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    this.sending.set(true);

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          access_key: '7bcdde97-4a36-4fae-9341-f67ff58f26ac',
          subject: `📩 Nouveau message : ${this.model.sujet}`,
          from_name: 'SOGUIAM Site',
          name: this.model.nom,
          email: this.model.email,
          phone: this.model.telephone,
          message: `
📌 Sujet : ${this.model.sujet}

👤 Nom : ${this.model.nom}
📧 Email : ${this.model.email}
📞 Téléphone : ${this.model.telephone}

💬 Message :
${this.model.message}

—
Envoyé depuis le site SOGUIAM
          `.trim(),
        }),
      });

      if (!response.ok) throw new Error('Erreur réseau');

      // ✅ SUCCÈS : On affiche le toast global
      this.toast.show(
        'Message envoyé !',
        'Votre demande a bien été reçue.'
      );

      form.resetForm();
      this.model = { nom: '', email: '', telephone: '', sujet: '', message: '' };

    } catch (error) {
      console.error(error);
      // ⚠️ ERREUR : On affiche un toast d'erreur
      this.toast.show(
        'Erreur',
        "Impossible d'envoyer le message. Veuillez réessayer.",
        'error'
      );
    } finally {
      this.sending.set(false);
    }
  }
}