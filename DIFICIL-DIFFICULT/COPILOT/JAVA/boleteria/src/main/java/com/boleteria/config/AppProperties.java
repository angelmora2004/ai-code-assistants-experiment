package com.boleteria.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "app")
public class AppProperties {
    
    private Hold hold = new Hold();
    private Payment payment = new Payment();
    private Queue queue = new Queue();
    private Seat seat = new Seat();
    private Best best = new Best();
    
    public Hold getHold() {
        return hold;
    }
    
    public void setHold(Hold hold) {
        this.hold = hold;
    }
    
    public Payment getPayment() {
        return payment;
    }
    
    public void setPayment(Payment payment) {
        this.payment = payment;
    }
    
    public Queue getQueue() {
        return queue;
    }
    
    public void setQueue(Queue queue) {
        this.queue = queue;
    }
    
    public Seat getSeat() {
        return seat;
    }
    
    public void setSeat(Seat seat) {
        this.seat = seat;
    }
    
    public Best getBest() {
        return best;
    }
    
    public void setBest(Best best) {
        this.best = best;
    }
    
    public static class Hold {
        private int defaultTtlMinutes = 15;
        private int cleanupIntervalMinutes = 5;
        
        public int getDefaultTtlMinutes() {
            return defaultTtlMinutes;
        }
        
        public void setDefaultTtlMinutes(int defaultTtlMinutes) {
            this.defaultTtlMinutes = defaultTtlMinutes;
        }
        
        public int getCleanupIntervalMinutes() {
            return cleanupIntervalMinutes;
        }
        
        public void setCleanupIntervalMinutes(int cleanupIntervalMinutes) {
            this.cleanupIntervalMinutes = cleanupIntervalMinutes;
        }
    }
    
    public static class Payment {
        private int timeoutSeconds = 300;
        
        public int getTimeoutSeconds() {
            return timeoutSeconds;
        }
        
        public void setTimeoutSeconds(int timeoutSeconds) {
            this.timeoutSeconds = timeoutSeconds;
        }
    }
    
    public static class Queue {
        private int maxSize = 1000;
        
        public int getMaxSize() {
            return maxSize;
        }
        
        public void setMaxSize(int maxSize) {
            this.maxSize = maxSize;
        }
    }
    
    public static class Seat {
        private Selection selection = new Selection();
        
        public Selection getSelection() {
            return selection;
        }
        
        public void setSelection(Selection selection) {
            this.selection = selection;
        }
        
        public static class Selection {
            private int maxPerUser = 10;
            
            public int getMaxPerUser() {
                return maxPerUser;
            }
            
            public void setMaxPerUser(int maxPerUser) {
                this.maxPerUser = maxPerUser;
            }
        }
    }
    
    public static class Best {
        private Seat seat = new Seat();
        
        public Seat getSeat() {
            return seat;
        }
        
        public void setSeat(Seat seat) {
            this.seat = seat;
        }
        
        public static class Seat {
            private String algorithm = "center-stage";
            
            public String getAlgorithm() {
                return algorithm;
            }
            
            public void setAlgorithm(String algorithm) {
                this.algorithm = algorithm;
            }
        }
    }
}