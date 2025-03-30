export interface ChatMessage {
    author: string | undefined; // Nom du joueur
    content: string; // Contenu du message
    timestamp: string; // Horodatage au format HH:MM:SS
}
