import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  AfterViewChecked,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService, ChatMessage } from '../../core/services/chat.service';

@Component({
  selector:    'app-chatbot',
  standalone:  true,
  imports:     [CommonModule, FormsModule],
  templateUrl: './chatbot.component.html',
  styleUrls:   ['./chatbot.component.scss']
})
export class ChatbotComponent implements OnInit, AfterViewChecked, OnDestroy {

  @ViewChild('messagesEnd') messagesEnd!: ElementRef;

  isOpen       = false;
  loading      = false;
  userInput    = '';
  showHistory  = false;
  chatHistory: any[] = [];

  // Variables pour la modale de confirmation
  showDeleteConfirm = false;
  deleteInProgress = false;

  private shouldScroll = false;

  messages: ChatMessage[] = [
    {
      role:      'assistant',
      content:   '👋 Bonjour ! Je suis **EcoBot**, votre assistant carbone. Posez-moi vos questions sur le GHG Protocol, les Scopes, l\'ADEME ou vos émissions !',
      timestamp: new Date()
    }
  ];

  suggestions = [
    'C\'est quoi le Scope 1 ?',
    'Comment réduire mes émissions ?',
    'Qu\'est-ce que tCO₂e ?',
    'Différence Scope 2 et Scope 3 ?',
  ];

  constructor(
    private chatService: ChatService,
    private cdr:         ChangeDetectorRef
  ) {}

  ngOnInit(): void {}

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  ngOnDestroy(): void {}

  toggleChat(): void {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.shouldScroll = true;
      this.showHistory  = false;
    }
  }

  sendSuggestion(text: string): void {
    this.userInput = text;
    this.send();
  }

  send(): void {
    const msg = this.userInput.trim();
    if (!msg || this.loading) return;

    this.messages.push({ role: 'user', content: msg, timestamp: new Date() });
    this.userInput    = '';
    this.loading      = true;
    this.shouldScroll = true;
    this.cdr.detectChanges();

    this.chatService.sendMessage(msg, this.messages).subscribe({
      next: (res) => {
        this.messages.push({
          role:      'assistant',
          content:   res.reply,
          timestamp: new Date()
        });
        this.loading      = false;
        this.shouldScroll = true;
        this.cdr.detectChanges();
      },
      error: () => {
        this.messages.push({
          role:      'assistant',
          content:   '⚠️ Service temporairement indisponible. Réessayez dans un instant.',
          timestamp: new Date()
        });
        this.loading      = false;
        this.shouldScroll = true;
        this.cdr.detectChanges();
      }
    });
  }

  clearChat(): void {
    this.messages = [this.messages[0]];
    this.cdr.detectChanges();
  }

  loadHistory(): void {
    this.chatService.getHistory().subscribe({
      next: (history) => {
        this.chatHistory = history;
        this.showHistory = true;
        this.cdr.detectChanges();
      },
      error: () => console.error('Erreur chargement historique')
    });
  }

  closeHistory(): void {
    this.showHistory = false;
  }

  // Ouvre la modale de confirmation
  confirmDeleteHistory(): void {
    this.showDeleteConfirm = true;
  }

  // Ferme la modale sans supprimer
  cancelDeleteHistory(): void {
    this.showDeleteConfirm = false;
  }

  // Supprime l'historique après confirmation
  deleteHistoryConfirmed(): void {
    this.deleteInProgress = true;
    this.chatService.deleteHistory().subscribe({
      next: () => {
        this.chatHistory = [];
        this.showDeleteConfirm = false;
        this.deleteInProgress = false;
        // Option : refermer le panneau d'historique
        this.showHistory = false;
        this.cdr.detectChanges();
      },
      error: () => {
        console.error('Erreur suppression historique');
        this.deleteInProgress = false;
        // Optionnel : afficher un message d'erreur dans la modale
        this.cdr.detectChanges();
      }
    });
  }

  formatMessage(content: string): string {
    if (!content) return '';
    return content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g,     '<em>$1</em>')
      .replace(/\n/g,            '<br>');
  }

  private scrollToBottom(): void {
    try {
      this.messagesEnd?.nativeElement?.scrollIntoView({ behavior: 'smooth' });
    } catch {}
  }
}