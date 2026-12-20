import { Component } from '@angular/core';
import { ContactSectionComponent } from '../../../shared/components/contact-section/contact-section';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [ContactSectionComponent],
  templateUrl: './contact.html',
  styleUrl: './contact.scss'
})
export class ContactComponent {}